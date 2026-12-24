// Turns a Spotify (or Apple Music, or Deezer) song link into a playable song.
// `fetch` is passed in so the tests can run without the network.

export class UserError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

const SPOTIFY_KINDS = {
  album: 'an album', playlist: 'a playlist', artist: 'an artist',
  episode: 'a podcast episode', show: 'a podcast',
};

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
  if (u.hostname === 'www.deezer.com' || u.hostname === 'deezer.com') {
    const id = u.pathname.match(/^\/(?:\w\w\/)?track\/(\d+)\/?$/)?.[1];
    if (id) return { service: 'deezer', id, url: `https://www.deezer.com/track/${id}` };
    throw new UserError('That Deezer link isn’t for a single song.');
  }
  throw new UserError('That isn’t a Spotify song link. You can also type a song name instead.');
}

function spotify(kind, id) {
  if (kind !== 'track') {
    throw new UserError(`That link is for ${SPOTIFY_KINDS[kind] ?? 'something else'}. Paste the link to a single song.`);
  }
  return { service: 'spotify', id, url: `https://open.spotify.com/track/${id}` };
}

async function get(fetch, url, as = 'json') {
  const r = await fetch(url, {
    headers: { 'user-agent': 'Mozilla/5.0 (compatible; Passalong/1.0)', 'accept-language': 'en' },
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status} from ${new URL(url).hostname}`), { status: r.status });
  return r[as]();
}

/** Share-sheet short links redirect to open.spotify.com. Only Spotify hosts are followed. */
async function expand(fetch, url) {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(8000) });
    const to = r.headers.get('location');
    const next = to && new URL(to, url);
    if (!next || !/(^|\.)spotify\.(com|link)$|^spotify\.app\.link$/.test(next.hostname)) break;
    const link = next.hostname === 'open.spotify.com' ? parseLink(next.href) : null;
    if (link?.id) return link;
    url = `https://${next.host}${next.pathname}${next.search}`;
  }
  throw new UserError('Couldn’t open that short link. Open it in a browser and copy the full link.');
}

const decode = (s) => s
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

/** Reads the link-preview tags on a public Spotify song page. */
export function readSpotifyPage(html) {
  const tags = {};
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const k = tag.match(/(?:property|name)="([^"]+)"/)?.[1];
    const v = tag.match(/content="([^"]*)"/)?.[1];
    if (k && v && !(k in tags)) tags[k] = decode(v);
  }
  // og:description reads "Artist · Album · Song · 1987"
  const parts = (tags['og:description'] ?? '').split(' · ');
  const looksRight = parts.length >= 3 && parts.includes('Song');
  return {
    title: looksRight ? tags['og:title'] : undefined,
    artist: tags['music:musician_description'] ?? (looksRight ? parts[0] : undefined),
    album: looksRight && parts.length === 4 ? parts[1] : undefined,
    art: tags['og:image'],
    seconds: Number(tags['music:duration']) || undefined,
  };
}

const norm = (s = '') => s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')
  .replace(/[([](?:feat|ft|with)\b.*?[)\]]/g, '').replace(/\s(?:feat|ft)\..*$/, '')
  .replace(/\s-\s.*(?:remaster|version|edit|mono|stereo).*$/, '').replace(/[([].*?remaster.*?[)\]]/g, '')
  .replace(/&/g, 'and').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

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

const PLATFORMS = [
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
  trackTimeMillis: t.duration * 1000, trackViewUrl: https(t.link), art: https(t.album?.cover_big), id: t.id,
});
const fromApple = (t) => ({ ...t, art: https(t.artworkUrl100?.replace(/\/\d+x\d+bb\./, '/600x600bb.')), id: t.trackId });

async function deezer(fetch, path) {
  const r = await get(fetch, `https://api.deezer.com/${path}`);
  // Deezer reports errors, such as too many requests, inside a 200 answer.
  if (r.error) throw new Error(`Deezer: ${r.error.message}`);
  return r;
}

const NOT_THE_SONG = /\b(cover|karaoke|instrumental|reaction|remix|live|sped up|slowed|nightcore|tutorial|lesson|8d)\b/;

/** Picks the most faithful YouTube result: right title, right artist, no covers or remixes. */
export function bestVideo(song, items) {
  const t = norm(song.title), a = norm((song.artist ?? '').split(/,|&/)[0]);
  const wanted = song.title.toLowerCase();
  let best, top = 0;
  (items ?? []).forEach((v, i) => {
    const title = decode(v.snippet?.title ?? ''), channel = norm(v.snippet?.channelTitle);
    const nt = norm(title);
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

export async function resolveSong(text, { fetch = globalThis.fetch, country = 'US', youtubeKey } = {}) {
  let link = parseLink(text);
  if (link?.short) link = await expand(fetch, link.short);
  if (!link) throw new UserError('Paste a Spotify song link.');
  let failed = false;
  const settle = (p) => p.catch((e) => { failed = true; console.warn(`[lookup] ${e.message}`); return null; });

  // 1. What song is it?
  const found = {};
  let page, embed;
  if (link.service === 'spotify') {
    [page, embed] = await Promise.all([
      settle(get(fetch, link.url, 'text').then(readSpotifyPage)),
      settle(get(fetch, `https://open.spotify.com/oembed?url=${encodeURIComponent(link.url)}`)),
    ]);
  } else if (link.service === 'apple') {
    const r = await settle(get(fetch, `https://itunes.apple.com/lookup?country=${country}&id=${link.id}`));
    const t = r?.results?.find((x) => x.kind === 'song');
    if (t) found.apple = fromApple(t);
  } else {
    const t = await settle(deezer(fetch, `track/${link.id}`));
    if (t) found.deezer = fromDeezer(t);
  }
  const src = found.apple ?? found.deezer;
  const song = {
    title: page?.title ?? src?.trackName ?? embed?.title,
    artist: page?.artist ?? src?.artistName,
    album: page?.album ?? src?.collectionName,
    seconds: page?.seconds ?? (src ? src.trackTimeMillis / 1000 : undefined),
  };
  if (!song.title) throw new UserError('Couldn’t find that song. Check the link, or type its name instead.', 404);

  // 2. Where else is it?
  const q = encodeURIComponent([song.title, song.artist].filter(Boolean).join(' '));
  const known = Boolean(song.artist); // without the artist, a match would be a guess
  const [apple, dz, video] = await Promise.all([
    found.apple ?? (known ? settle(get(fetch, `https://itunes.apple.com/search?entity=song&limit=25&country=${country}&term=${q}`)
      .then((r) => bestMatch(song, r.results?.map(fromApple)))) : null),
    found.deezer ?? (known ? settle(deezer(fetch, `search?limit=15&q=${q}`)
      .then((r) => bestMatch(song, r.data?.map(fromDeezer)))) : null),
    youtubeKey ? settle(findVideo(fetch, song, q, youtubeKey, country)) : null,
  ]);

  const exact = {
    youtube: video ? `https://www.youtube.com/watch?v=${video}` : undefined,
    apple: https(apple?.trackViewUrl), deezer: dz?.trackViewUrl,
  };
  return {
    id: `${link.service}:${link.id}`, source: link.url,
    title: song.title, artist: song.artist ?? '', album: song.album ?? '',
    art: https(page?.art) ?? https(embed?.thumbnail_url) ?? src?.art ?? apple?.art ?? dz?.art ?? null,
    video: video ?? null,
    preview: https(apple?.previewUrl) ?? null,
    links: PLATFORMS.map(([id, name, search]) => ({ id, name, url: exact[id] ?? search(q), exact: Boolean(exact[id]) })),
    // A lookup that failed (as opposed to finding nothing) should not be cached.
    partial: failed,
  };
}

export async function searchSongs(q, { fetch = globalThis.fetch, country = 'US' } = {}) {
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
    throw new UserError('Song search isn’t answering right now. Try again in a minute.', 502);
  }
}
