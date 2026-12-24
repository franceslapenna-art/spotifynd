import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseLink, resolveSong, bestMatch, bestVideo, songInVideo, videoQuery, searchSongs } from '../docs/resolve.js';
import { fake, covers, LINK, appleTrack, videos } from './fake.js';

console.warn = () => {};
const id = LINK.split('/').pop();
const VIDEO = 'https://youtu.be/dQw4w9WgXcQ?si=x';
const links = (s) => Object.fromEntries(s.links.map((x) => [x.id, x]));
const run = (text, o = {}, f = fake()) => resolveSong(text, { fetch: f, compareCovers: covers, ...o });

test('reads every shape of song link', () => {
  for (const s of [LINK, `${LINK}?si=abc`, `open.spotify.com/track/${id}`, `spotify:track:${id}`,
    `https://open.spotify.com/intl-de/track/${id}`, `Listen to this! ${LINK}?si=x thanks`]) assert.equal(parseLink(s).id, id, s);
  for (const s of [VIDEO, 'https://www.youtube.com/watch?app=x&v=dQw4w9WgXcQ&t=3', 'https://music.youtube.com/watch?v=dQw4w9WgXcQ&list=1',
    'https://m.youtube.com/shorts/dQw4w9WgXcQ']) assert.equal(parseLink(s).id, 'dQw4w9WgXcQ', s);
  assert.equal(parseLink('some song name'), null);
});
test('explains links it cannot use', () => {
  assert.throws(() => parseLink(LINK.replace('track', 'playlist')), /a playlist/);
  assert.throws(() => parseLink('https://open.spotify.com.evil.test/track/x'), /isn’t a Spotify/);
  assert.throws(() => parseLink('https://open.spotify.com/track/short'), /cut off/);
  assert.throws(() => parseLink('https://youtube.com/playlist?list=1'), /single video/);
});
test('Spotify link: the cover picks the right artist', async () => {
  const s = await run(LINK);
  assert.equal(s.artist, 'The Band'); assert.equal(s.album, 'First Album'); assert.equal(s.preview, appleTrack.previewUrl);
  assert.equal(s.art, `https://i.scdn.co/image/${'ab'.repeat(20)}`);
  const l = links(s);
  assert.equal(l.spotify.url, LINK); assert.equal(l.apple.url, appleTrack.trackViewUrl); assert.ok(l.deezer.exact); assert.ok(!l.tidal.exact);
});
test('short Spotify links work when Spotify names the song, and explain when not', async () => {
  assert.equal((await run('https://spotify.link/abc')).id, `spotify:${id}`);
  await assert.rejects(run('https://spotify.link/abc', {}, fake({ spotify: false })), /shortened/);
});
test('every file asks for the same version, so an update never mixes old and new', async () => {
  const text = (await Promise.all(['index.html', 'app.js'].map((f) => readFile(new URL(`../docs/${f}`, import.meta.url), 'utf8')))).join('');
  const v = [...text.matchAll(/(?:app|resolve|browser|style)\.(?:js|css)(\?v=\d+)?/g)].map((m) => m[1]);
  const file = (await readFile(new URL('../docs/version.txt', import.meta.url), 'utf8')).trim();
  assert.equal(v[0], `?v=${file}`); assert.ok(text.includes(`const VERSION = '${file}'`));
  assert.ok(v.length >= 4 && v[0] && new Set(v).size === 1, String(v));
});
test('asks when no cover matches, and uses the answer', async () => {
  const o = { compareCovers: async () => [] };
  const s = await run(LINK, o);
  assert.deepEqual(s.choose.map((c) => c.artist), ['Karaoke Crew', 'The Band']);
  assert.equal((await run(LINK, { ...o, pick: s.choose[1] })).artist, 'The Band');
});
test('YouTube link: finds the song elsewhere and keeps the video', async () => {
  const s = await run(VIDEO);
  assert.equal(s.title, 'Rock & Roll'); assert.equal(s.artist, 'The Band'); assert.equal(s.video, 'dQw4w9WgXcQ');
  const l = links(s);
  assert.ok(l.apple.exact && l.deezer.exact && l.youtube.exact); assert.match(l.spotify.url, /open\.spotify\.com\/search\/Rock/);
});
test('YouTube link that is no known song still plays', async () => {
  const s = await run(VIDEO, {}, fake({ video: 'My holiday' }));
  assert.equal(s.title, 'My holiday'); assert.equal(s.video, 'dQw4w9WgXcQ'); assert.ok(!links(s).apple.exact);
});
test('reads song names out of video titles', () => {
  assert.equal(videoQuery('Queen – Bohemian Rhapsody (Official Video Remastered)', 'Queen Official'), 'Queen Bohemian Rhapsody');
  assert.equal(videoQuery('Mr. Brightside', 'The Killers - Topic'), 'Mr. Brightside The Killers');
  const r = [{ trackName: 'Hello (Remix)', artistName: 'Adele' }, { trackName: 'Hello', artistName: 'Adele' }, { trackName: 'Hello', artistName: 'Lionel Richie' }];
  assert.equal(songInVideo('Adele - Hello', 'AdeleVEVO', r), r[1]);
  const v = [{ trackName: 'Never Gonna Give You Up', artistName: 'Rick Astley' }];
  assert.equal(songInVideo('Rick Astley - Never Gonna Give You Up (Official Video) (4K Remaster)', 'Rick Astley', v), v[0]);
  assert.equal(songInVideo('Hello there world', 'Someone', r), undefined);
});
test('a YouTube key finds the video; without one there is a preview', async () => {
  const f = fake();
  assert.equal((await run(LINK, { youtubeKey: 'k' }, f)).video, 'dQw4w9WgXcQ');
  assert.ok(!f.calls.some((c) => c.includes('key=')), 'the key stays out of addresses');
  assert.equal((await run(LINK, { youtubeKey: 'k' }, fake({ youtube: false }))).video, null);
  assert.equal((await run(LINK)).video, null);
});
test('copes when one service is down', async () => {
  const s = await run(LINK, {}, fake({ apple: false }));
  assert.equal(s.artist, 'The Band'); assert.equal(s.previewFrom, 'Deezer'); assert.ok(s.preview);
  await assert.rejects(run(LINK, {}, fake({ spotify: false })), /Couldn’t find/);
  assert.match((await searchSongs('x', { fetch: fake() }))[0].link, /deezer/);
  assert.match((await searchSongs('x', { fetch: fake({ deezer: false }) }))[0].link, /apple/);
});
test('never accepts someone else’s version', () => {
  assert.equal(bestMatch({ title: 'Rock & Roll', artist: 'The Band' }, [{ ...appleTrack, artistName: 'Karaoke Crew' }]), null);
  assert.ok(bestMatch({ title: 'Rock & Roll - 2011 Remaster', artist: 'The Band, Guest' }, [appleTrack]));
  const song = { title: 'Rock & Roll', artist: 'The Band' };
  assert.equal(bestVideo(song, videos), 'dQw4w9WgXcQ'); assert.equal(bestVideo(song, [videos[1]]), undefined);
});
