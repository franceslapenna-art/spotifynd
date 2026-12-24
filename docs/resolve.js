// Turns a Spotify, YouTube, Apple Music or Deezer link into a playable song.
// Runs in the browser. `fetch` and `compareCovers` are passed in (see browser.js), so tests need no network.

export class UserError extends Error {}

const SPOTIFY_KINDS = {
  album: 'an album', playlist: 'a playlist', artist: 'an artist',
  episode: 'a podcast episode', show: 'a podcast',
};

const VIDEO_ID = /^[\w-]{11}$/;

/** Finds a song link in pasted text. Returns {service,id,url}, {short}, or null. */
export function parseLink(text) {
  const s = String(text ?? '').trim();
  const uri = s.match(/spotify:(\w+):([A-Za-z0-9]{22})\b/);
  if (uri) return spotify(uri[1], uri[2]);
  const raw = s.match(/(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}\/[^\s<>"']*/i)?.[0];
  if (!raw) return null;
  let u;
  try { u = new URL(/^https?:/i.test(raw) ? raw : `https://${raw}`); } catch { return null; }
  if (u.hostname === 'open.spotify.com' || u.hostname === 'play.spotify.com') {
    const m = u.pathname.match(/^\/(?:intl-[\w-]+\/)?(?:embed\/)?(\w+)\/([A-Za-z0-9]{22})\/?$/);
    if (m) return spotify(m[1], m[2]);
    throw new UserError('That Spotify link looks cut off. Copy it again from the song’s Share menu.');
  }
  if (u.hostname === 'spotify.link' || u.hostname === 'spotify.app.link') {
    return { short: `https://${u.hostname}${u.pathname}` };
  }
  if (u.hostname === 'music.apple.com' || u.hostname === 'itunes.apple.com') {
    const id = u.searchParams.get('i') ?? u.pathname.match(/\/song\/(?:[^/]+\/)?(\d+)/)?.[1];
    if (id && /^\d+$/.test(id)) return { service: 'apple', id, url: `https://music.apple.com/us/song/${id}` };
    throw new UserError('That Apple Music link isn’t for a single song.');
  }
  if (/^(www\.|m\.|music\.)?youtube\.com$|^youtu\.be$/.test(u.hostname)) {
    const id = u.hostname === 'youtu.be' ? u.pathname.slice(1).split('/')[0]
      : u.searchParams.get('v') ?? u.pathname.match(/^\/(?:shorts|live|embed)\/([^/]+)/)?.[1];
    if (VIDEO_ID.test(id ?? '')) return { service: 'youtube', id, url: `https://www.youtube.com/watch?v=${id}` };
    throw new UserError('That YouTube link isn’t for a single video.');
  }
  if (u.hostname === 'www.deezer.com' || u.hostname === 'deezer.com') {
    const id = u.pathname.match(/^\/(?:\w\w\/)?track\/(\d+)\/?$/)?.[1];
    if (id) return { service: 'deezer', id, url: `https://www.deezer.com/track/${id}` };
    throw new UserError('That Deezer link isn’t for a single song.');
  }
  throw new UserError('That isn’t a Spotify or YouTube song link. You can also type a song name instead.');
}

function spotify(kind, id) {
  if (kind !== 'track') {
    throw new UserError(`That link is for ${SPOTIFY_KINDS[kind] ?? 'something else'}. Paste the link to a single song.`);
  }
  return { service: 'spotify', id, url: `https://open.spotify.com/track/${id}` };
}

// No custom headers: they would make browsers ask permission first, which these services refuse.
async function get(fetch, url, retry = true) {
  const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (retry && (r.status === 403 || r.status === 429)) { // asked too quickly
    await new Promise((ok) => setTimeout(ok, 1500));
    return get(fetch, url, false);
  }
  if (!r.ok) throw new Error(`HTTP ${r.status} from ${new URL(url).hostname}`);
  return r.json();
}

/** A page cannot follow Spotify's short links itself, but Spotify's link-preview service may name the song. */
async function expand(fetch, short) {
  const card = await get(fetch, `https://open.spotify.com/oembed?url=${encodeURIComponent(short)}`).catch(() => null);
  const m = card?.iframe_url?.match(/\/embed\/(\w+)\/([A-Za-z0-9]{22})/);
  if (!m) throw new UserError('That’s a shortened Spotify link, and Spotify won’t say which song it is. Open it, then copy the link from the page it opens. Or type the song’s name here.');
  return spotify(m[1], m[2]);
}

const decode = (s) => s
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const flat = (s = '') => s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')
  .replace(/&/g, 'and').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const norm = (s = '') => flat(s.toLowerCase()
  .replace(/[([](?:feat|ft|with)\b.*?[)\]]/g, '').replace(/\s(?:feat|ft)\..*$/, '')
  .replace(/\s-\s.*(?:remaster|version|edit|mono|stereo).*$/, '').replace(/[([].*?remaster.*?[)\]]/g, ''));

/** Picks the Apple result that is really the same song, or none. */
export function bestMatch(song, results) {
  const t = norm(song.title);
  const a = norm(song.artist);
  let best = null, top = 0;
  for (const r of results ?? []) {
    const rt = norm(r.trackName), ra = norm(r.artistName);
    if (!rt || rt !== t) continue;
    if (a && !(` ${ra} `.includes(` ${a} `) || ` ${a} `.includes(` ${ra} `))) {
      const first = norm((song.artist ?? '').split(/,|&/)[0]);
      if (!first || !` ${ra} `.includes(` ${first} `)) continue;
    }
    let score = 1 + (ra === a ? 1 : 0) + (r.previewUrl ? 0.5 : 0);
    if (song.seconds && r.trackTimeMillis) score += Math.abs(r.trackTimeMillis / 1000 - song.seconds) < 4 ? 2 : -0.5;
    if (score > top) { top = score; best = r; }
  }
  return best;
}

export const PLATFORMS = [
  ['spotify', 'Spotify', (q) => `https://open.spotify.com/search/${q}`],
  ['youtube', 'YouTube', (q) => `https://www.youtube.com/results?search_query=${q}`],
  ['apple', 'Apple Music', (q) => `https://music.apple.com/us/search?term=${q}`],
  ['deezer', 'Deezer', (q) => `https://www.deezer.com/search/${q}`],
  ['youtubeMusic', 'YouTube Music', (q) => `https://music.youtube.com/search?q=${q}`],
  ['tidal', 'Tidal', (q) => `https://tidal.com/search?q=${q}`],
  ['amazon', 'Amazon Music', (q) => `https://music.amazon.com/search/${q}`],
  ['soundcloud', 'SoundCloud', (q) => `https://soundcloud.com/search?q=${q}`],
];

const https = (u) => (typeof u === 'string' && u.startsWith('https://') ? u : undefined);

// Both catalogues are read into Apple's field names, so one matcher serves both.
const fromDeezer = (t) => ({
  trackName: t.title, artistName: t.artist?.name, collectionName: t.album?.title,
  trackTimeMillis: t.duration * 1000, trackViewUrl: https(t.link), previewUrl: https(t.preview),
  art: https(t.album?.cover_big), thumb: https(t.album?.cover_small), id: t.id,
});
const fromApple = (t) => ({ ...t, art: https(t.artworkUrl100?.replace(/\/\d+x\d+bb\./, '/600x600bb.')), thumb: https(t.artworkUrl60), id: t.trackId });

async function deezer(fetch, path) {
  const r = await get(fetch, `https://api.deezer.com/${path}`);
  // Deezer reports errors, such as too many requests, inside a 200 answer.
  if (r.error) throw new Error(`Deezer: ${r.error.message}`);
  return r;
}

const NOT_THE_SONG = /\b(cover|mix|karaoke|instrumental|reaction|remix|live|sped up|slowed|nightcore|tutorial|lesson|8d)\b/;

/** Picks the most faithful YouTube result: right title, right artist, no covers or remixes. */
export function bestVideo(song, items) {
  const t = norm(song.title), a = norm((song.artist ?? '').split(/,|&/)[0]);
  const wanted = song.title.toLowerCase();
  let best, top = 0;
  (items ?? []).forEach((v, i) => {
    const title = decode(v.snippet?.title ?? ''), channel = norm(v.snippet?.channelTitle);
    const nt = flat(title);
    if (!/^[\w-]{11}$/.test(v.id?.videoId) || !` ${nt} `.includes(` ${t} `)) return;
    const squashed = channel.replace(/ /g, '');
    const byArtist = a && squashed.includes(a.replace(/ /g, ''));
    if (a && !byArtist && !` ${nt} `.includes(` ${a} `)) return;
    const odd = title.toLowerCase().match(NOT_THE_SONG)?.[0];
    const score = 10 - i * 0.5 + (byArtist ? 4 : 0) - (odd && !wanted.includes(odd) ? 8 : 0);
    if (score > top) { top = score; best = v.id.videoId; }
  });
  return best;
}

async function findVideo(fetch, song, q, key, country) {
  const r = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&videoCategoryId=10&maxResults=8&regionCode=${country}&q=${q}`,
    { headers: { 'x-goog-api-key': key }, signal: AbortSignal.timeout(8000) });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`YouTube ${r.status}: ${body.error?.message ?? 'no details'}`);
  return bestVideo(song, body.items);
}

/** The plain title, without "- Remastered 2011" or "(feat. Someone)". */
const plainTitle = (t) => t.replace(/\s[([](?:feat|ft|with)\b.*?[)\]]/i, '')
  .replace(/\s-\s.*(?:remaster|version|edit|mono|stereo).*$/i, '').trim();

/** Every size of a Spotify cover is served here under the same name. */
const spotifyArt = (u) => {
  const id = u?.match(/\/image\/([0-9a-f]{40})$/)?.[1];
  return id ? `https://i.scdn.co/image/${id}` : https(u);
};

// Average colour difference per pixel, 0 to 255. Real pairs measured 1 to 11, different covers 25 and up.
const SAME_COVER = 16;

/** Spotify tells a web page the title and cover but not the artist, so the cover settles who it is by. */
async function identifyByCover(title, art, lists, compareCovers) {
  const same = lists.map((l) => l.filter((t) => norm(t.trackName) === norm(title)));
  const all = same.flat().filter((t) => t.thumb);
  const covers = [...new Set(all.map((t) => t.thumb))].slice(0, 250);
  const far = art && covers.length ? await compareCovers(art, covers) : [];
  const dist = new Map(covers.map((c, i) => [c, far[i] ?? Infinity]));
  const best = same.map((l) => l.filter((t) => dist.get(t.thumb) < SAME_COVER)
    .sort((x, y) => dist.get(x.thumb) - dist.get(y.thumb))[0]);
  return { best, same: same.flat() };
}

/** Works out which song a video is of, from its title and channel. */
export function songInVideo(title, channel, results) {
  // `flat`, not `norm`: "Artist - Song (Remaster)" must keep its second half.
  const t = ` ${flat(title)} `;
  const who = (flat(title) + flat(channel)).replace(/ /g, '');
  const odd = (s) => s.toLowerCase().match(NOT_THE_SONG)?.[0];
  let best, top = 0;
  results.forEach((r, i) => {
    const rt = norm(plainTitle(r.trackName ?? '')), ra = norm((r.artistName ?? '').split(/,|&/)[0]);
    if (!rt || !ra || !t.includes(` ${rt} `) || !who.includes(ra.replace(/ /g, ''))) return;
    if (rt === ra && t.split(` ${rt} `).length < 3 && !flat(channel).replace(/ /g, '').includes(ra.replace(/ /g, ''))) return; // only the artist was named
    const o = odd(r.trackName);
    const score = 50 + rt.length - i * 0.5 - (o && !title.toLowerCase().includes(o) ? 30 : 0);
    if (score > top) { top = score; best = r; }
  });
  return best;
}

export const videoQuery = (title, channel) => {
  const t = title.replace(/[([][^)\]]*\b(?:official|video|audio|lyrics?|visuali[sz]er|remaster(?:ed)?|hd|hq|4k|mv|m\/v)\b[^)\]]*[)\]]/gi, ' ')
    .replace(/\b(?:official\s+)?(?:music\s+|lyric\s+)?video\b/gi, ' ');
  const by = channel.replace(/\s-\sTopic$|VEVO$|\bofficial\b/gi, '').replace(/([a-z])([A-Z])/g, '$1 $2');
  return (/\s[-–—|:]\s/.test(t) ? t : `${t} ${by}`).replace(/[-–—|:"“”]/g, ' ').replace(/\s+/g, ' ').trim();
};

/**
 * Returns a song, or {choose: [...]} when only the person can tell which one it is.
 * Call again with one of those as `pick`.
 */
export async function resolveSong(text, { fetch, compareCovers = async () => [], country = 'US', youtubeKey, pick } = {}) {
  let link = parseLink(text);
  if (link?.short) link = await expand(fetch, link.short);
  if (!link) throw new UserError('Paste a Spotify or YouTube song link.');
  const settle = (p) => p.catch((e) => { console.warn(`[lookup] ${e.message}`); return null; });
  const enc = encodeURIComponent;
  const apple = (params) => get(fetch, `https://itunes.apple.com/search?entity=song&country=${country}&${params}`)
    .then((r) => r.results.map(fromApple));
  const dz = (q, n) => deezer(fetch, `search?limit=${n}&q=${enc(q)}`).then((r) => r.data.map(fromDeezer));

  // 1. What song is it?
  const found = {};
  const song = {};
  let video;
  if (link.service === 'spotify') {
    const card = await settle(get(fetch, `https://open.spotify.com/oembed?url=${enc(link.url)}`));
    if (!card?.title) throw new UserError('Couldn’t find that song. Check the link, or type its name instead.');
    song.title = card.title; song.art = spotifyArt(card.thumbnail_url);
    if (pick) song.artist = pick.artist;
    else {
      const plain = plainTitle(card.title);
      const lists = await Promise.all([
        settle(apple(`limit=200&term=${enc(plain)}`)),
        settle(dz(plain, 100)),
      ]);
      const { best, same } = await identifyByCover(card.title, song.art, lists.map((l) => l ?? []), compareCovers);
      [found.apple, found.deezer] = best;
      song.artist = (best[0] ?? best[1])?.artistName;
      if (!song.artist) {
        const names = [...new Map(same.map((t) => [norm(t.artistName), t])).values()].slice(0, 24);
        if (names.length) return { title: song.title, choose: names.map((t) => ({ title: t.trackName, artist: t.artistName, art: t.art ?? null })) };
      }
    }
  } else if (link.service === 'youtube') {
    const card = await settle(get(fetch, `https://www.youtube.com/oembed?format=json&url=${enc(link.url)}`));
    if (!card?.title) throw new UserError('Couldn’t read that video. It may be private or removed.');
    video = link.id;
    const q = videoQuery(card.title, card.author_name ?? '');
    const lists = await Promise.all([settle(dz(q, 25)), settle(apple(`limit=25&term=${enc(q)}`))]);
    const hit = lists.map((l) => songInVideo(card.title, card.author_name ?? '', l ?? [])).find(Boolean);
    Object.assign(song, hit ? { title: hit.trackName, artist: hit.artistName, art: hit.art }
      : { title: card.title, artist: card.author_name, unsure: true });
  } else if (link.service === 'apple') {
    const r = await settle(get(fetch, `https://itunes.apple.com/lookup?country=${country}&id=${link.id}`));
    const t = r?.results?.find((x) => x.kind === 'song');
    if (t) found.apple = fromApple(t);
  } else {
    const t = await settle(deezer(fetch, `track/${link.id}`));
    if (t) found.deezer = fromDeezer(t);
  }
  const src = found.apple ?? found.deezer;
  song.title ??= src?.trackName; song.artist ??= src?.artistName;
  song.album = src?.collectionName;
  song.seconds = src ? src.trackTimeMillis / 1000 : undefined;
  if (!song.title) throw new UserError('Couldn’t find that song. Check the link, or type its name instead.');

  // 2. Where else is it?
  const words = song.unsure ? videoQuery(song.title, song.artist ?? '')
    : [plainTitle(song.title), song.artist].filter(Boolean).join(' ');
  const q = enc(words);
  const known = Boolean(song.artist) && !song.unsure; // without the artist, a match would be a guess
  const [a, d, v] = await Promise.all([
    found.apple ?? (known ? settle(apple(`limit=25&term=${q}`).then((l) => bestMatch(song, l))) : null),
    found.deezer ?? (known ? settle(dz(words, 15).then((l) => bestMatch(song, l))) : null),
    video ?? (youtubeKey && known ? settle(findVideo(fetch, song, q, youtubeKey, country)) : null),
  ]);
  const exact = {
    [link.service]: link.url, apple: https(a?.trackViewUrl), deezer: d?.trackViewUrl,
    ...(v && { youtube: `https://www.youtube.com/watch?v=${v}` }),
  };
  return {
    id: `${link.service}:${link.id}`, source: link.url,
    title: song.title, artist: song.artist ?? '', album: song.album ?? a?.collectionName ?? d?.collectionName ?? '',
    art: song.art ?? src?.art ?? a?.art ?? d?.art ?? null,
    video: v ?? null,
    preview: https(a?.previewUrl) ?? d?.previewUrl ?? null,
    previewFrom: https(a?.previewUrl) ? 'Apple Music' : 'Deezer',
    links: PLATFORMS.map(([id, name, search]) => ({ id, name, url: exact[id] ?? search(q), exact: Boolean(exact[id]) })),
  };
}

export async function searchSongs(q, { fetch, country = 'US' } = {}) {
  const term = encodeURIComponent(q);
  const shape = (service) => (t) => ({
    title: t.trackName, artist: t.artistName, album: t.collectionName ?? '', art: t.art ?? null,
    link: service === 'deezer' ? `https://www.deezer.com/track/${t.id}` : `https://music.apple.com/us/song/${t.id}`,
  });
  try {
    const r = await deezer(fetch, `search?limit=20&q=${term}`);
    const seen = new Set();
    const list = r.data.map(fromDeezer).map(shape('deezer')).filter((s) => {
      const k = `${s.title}|${s.artist}`.toLowerCase();
      return !seen.has(k) && seen.add(k);
    }).slice(0, 9);
    if (list.length) return list;
  } catch (e) { console.warn(`[search] ${e.message}`); }
  try {
    const r = await get(fetch, `https://itunes.apple.com/search?entity=song&limit=9&country=${country}&term=${term}`);
    return r.results.map(fromApple).map(shape('apple'));
  } catch (e) {
    console.warn(`[search] ${e.message}`);
    throw new UserError('Song search isn’t answering right now. Try again in a minute.');
  }
}

/** Today's chart, for the home page. */
export async function popularSongs({ fetch }) {
  const r = await deezer(fetch, 'chart/0/tracks?limit=12');
  return r.data.map(fromDeezer).filter((t) => t.art).map((t) => ({
    title: t.trackName, artist: t.artistName, art: t.art, link: `https://www.deezer.com/track/${t.id}`,
  }));
}
