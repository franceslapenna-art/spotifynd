import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLink, resolveSong, bestMatch, bestVideo, searchSongs } from '../lib/resolve.js';
import { makeServer } from '../server.js';
import { fake, LINK, appleTrack, videos } from './fake.js';

console.warn = () => {};
const id = LINK.split('/').pop();

test('reads every shape of Spotify song link', () => {
  for (const s of [LINK, `${LINK}?si=abc`, `open.spotify.com/track/${id}`, `spotify:track:${id}`,
    `https://open.spotify.com/intl-de/track/${id}`, `Listen to this! ${LINK}?si=x thanks`]) assert.equal(parseLink(s).id, id, s);
  assert.equal(parseLink('some song name'), null);
});
test('explains links it cannot play', () => {
  assert.throws(() => parseLink(LINK.replace('track', 'playlist')), /a playlist/);
  assert.throws(() => parseLink('https://open.spotify.com.evil.test/track/x'), /isn’t a Spotify/);
  assert.throws(() => parseLink('https://open.spotify.com/track/short'), /cut off/);
});
const key = { youtubeKey: 'k' };
test('finds the full song and links', async () => {
  const f = fake();
  const s = await resolveSong(LINK, { fetch: f, ...key });
  assert.equal(s.title, 'Rock & Roll'); assert.equal(s.artist, 'The Band'); assert.equal(s.album, 'First Album');
  assert.equal(s.video, 'dQw4w9WgXcQ'); assert.equal(s.preview, appleTrack.previewUrl);
  const l = Object.fromEntries(s.links.map((x) => [x.id, x]));
  assert.equal(l.deezer.exact, true); assert.equal(l.apple.url, appleTrack.trackViewUrl); assert.equal(l.tidal.exact, false);
  assert.ok(!f.calls.some((c) => c.includes('key=')), 'the key stays out of addresses');
});
test('gives a preview without a key or when YouTube fails', async () => {
  const s = await resolveSong(LINK, { fetch: fake() });
  assert.equal(s.video, null); assert.ok(s.preview); assert.equal(s.partial, false);
  const down = await resolveSong(LINK, { fetch: fake({ youtube: false }), ...key });
  assert.equal(down.video, null); assert.equal(down.partial, true);
});
test('says so when Spotify is down', async () => {
  await assert.rejects(resolveSong(LINK, { fetch: fake({ spotify: false }) }), /Couldn’t find/);
});
test('Deezer links work, and search falls back to Apple', async () => {
  assert.equal((await resolveSong('https://www.deezer.com/en/track/1', { fetch: fake() })).artist, 'The Band');
  assert.match((await searchSongs('x', { fetch: fake() }))[0].link, /deezer/);
  assert.match((await searchSongs('x', { fetch: fake({ deezer: false }) }))[0].link, /apple/);
});
test('skips karaoke and unrelated videos', () => {
  const song = { title: 'Rock & Roll', artist: 'The Band' };
  assert.equal(bestVideo(song, videos), 'dQw4w9WgXcQ');
  assert.equal(bestVideo(song, [videos[1]]), undefined);
});
test('short links stay on Spotify hosts', async () => {
  assert.equal((await resolveSong('https://spotify.link/abc', { fetch: fake() })).id, `spotify:${id}`);
  const f = fake();
  await assert.rejects(resolveSong('https://spotify.link/evil', { fetch: f }), /short link/);
  assert.ok(!f.calls.some((c) => c.includes('evil.test')));
});
test('never accepts a cover by someone else', () => {
  assert.equal(bestMatch({ title: 'Rock & Roll', artist: 'The Band' }, [{ ...appleTrack, artistName: 'Karaoke Crew' }]), null);
  assert.ok(bestMatch({ title: 'Rock & Roll - 2011 Remaster', artist: 'The Band, Guest' }, [appleTrack]));
});
test('server answers, and serves only its own files', async (t) => {
  const s = makeServer({ fetch: fake() }).listen(0, 'localhost');
  t.after(() => s.close());
  await new Promise((r) => s.once('listening', r));
  const b = `http://localhost:${s.address().port}`;
  assert.equal((await fetch(b)).status, 200);
  assert.equal((await fetch(`${b}/..%2fserver.js`)).status, 404);
  assert.equal((await (await fetch(`${b}/api/song?q=${encodeURIComponent(LINK)}`)).json()).title, 'Rock & Roll');
  assert.equal((await fetch(`${b}/api/song?q=`)).status, 400);
});
