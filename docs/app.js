import { resolveSong, searchSongs, popularSongs, PLATFORMS, UserError } from './resolve.js?v=5';
import { webFetch, compareCovers } from './browser.js?v=5';

// Phones keep an old copy of the page for a while. If a newer one is out, load it under a fresh address.
const VERSION = '5';
async function update() {
  try {
    const now = (await (await fetch('version.txt', { cache: 'no-store' })).text()).trim();
    const at = new URL(location.href);
    if (!/^\d+$/.test(now) || now === VERSION || at.searchParams.get('u') === now) return;
    if (document.body.classList.contains('home') && !document.getElementById('q').value) {
      at.searchParams.set('u', now);
      location.replace(at);
    }
  } catch { /* offline: keep what we have */ }
}
update();
addEventListener('pageshow', (e) => { if (e.persisted) update(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });

const $ = (id) => document.getElementById(id);
const country = (navigator.language.match(/-([A-Z]{2})\b/) ?? [])[1] ?? 'US';
let songs = [], current = null, player = null, api = null, turn = 0;

try { songs = JSON.parse(localStorage.getItem('songs') ?? '[]'); } catch { /* storage off */ }
const save = () => { try { localStorage.setItem('songs', JSON.stringify(songs)); } catch { /* storage off */ } };
const say = (text) => { $('msg').textContent = text ?? ''; $('msg').hidden = !text; };

let myApp = '';
const read = (k) => { try { return localStorage.getItem(k) ?? ''; } catch { return ''; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage off */ } };
const find = (text, pick) => resolveSong(text, { fetch: webFetch, compareCovers, country, youtubeKey: read('ytkey') || undefined, pick });

const videoId = (text) => text.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^\s#]*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})(?![\w-])/)?.[1];

async function submit(text, video, pick) {
  text = text.trim();
  if (!text) return $('q').focus();
  const mine = ++turn;
  say(); $('results').hidden = true; $('who').hidden = true;
  $('go').disabled = true; $('go').textContent = 'Finding…';
  try {
    if (/spotify:|https?:\/\/|\.(com|link)\//i.test(text)) {
      const song = await find(text, pick);
      if (mine !== turn) return;
      if (song.choose) {
        say(`Several artists have a song called “${song.title}”. Pick yours, or type the artist.`);
        showResults(song.choose, (c) => submit(text, video, c));
        $('who').hidden = false; $('artistname').value = '';
        $('who').onsubmit = (e) => { e.preventDefault(); const artist = $('artistname').value.trim(); if (artist) { unlockSound(); submit(text, video, { artist }); } };
        return;
      }
      $('q').value = '';
      // A YouTube link someone added by hand stays with the song.
      const byHand = video ?? songs.find((s) => s.id === song.id && s.byHand)?.video;
      if (byHand) attach(song, byHand);
      add(song); play(song);
    } else {
      const found = await searchSongs(text, { fetch: webFetch, country });
      if (mine !== turn) return;
      if (!found.length) return say(`No songs found for “${text}”. Try adding the artist.`);
      showResults(found, (s) => submit(s.link));
    }
  } catch (e) { if (mine === turn) { console.warn(e); say(e instanceof UserError ? e.message : 'Something went wrong. Check your connection and try again.'); } }
  finally { if (mine === turn) { $('go').disabled = false; label(); } }
}

function showResults(list, onPick) {
  $('results').replaceChildren(...list.map((s) => row(s, () => { unlockSound(); onPick(s); })));
  $('results').hidden = false;
}

function attach(song, video) {
  song.video = video; song.byHand = true;
  Object.assign(song.links.find((l) => l.id === 'youtube'), { url: `https://www.youtube.com/watch?v=${video}`, exact: true });
}

function add(song) {
  songs = [song, ...songs.filter((s) => s.id !== song.id)].slice(0, 60);
  save();
}

function el(tag, props = {}, ...kids) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
}

function row(song, onPick, onRemove) {
  const li = el('li', {}, el('button', { type: 'button', className: 'song', onclick: onPick },
    song.art ? el('img', { src: song.art, alt: '', loading: 'lazy' }) : el('i'),
    el('span', {}, el('b', { textContent: song.title }), el('small', { textContent: song.artist }))));
  if (onRemove) {
    const x = el('button', { type: 'button', className: 'x', textContent: '×', onclick: onRemove });
    x.setAttribute('aria-label', `Remove ${song.title}`);
    li.append(x);
  }
  return li;
}

function drawShelf() {
  $('shelf').hidden = !songs.length;
  $('queue').replaceChildren(...songs.map((s) => {
    const li = row(s, () => play(s), () => { songs = songs.filter((o) => o.id !== s.id); save(); drawShelf(); });
    if (s.id === current?.id) { li.classList.add('on'); li.firstChild.setAttribute('aria-current', 'true'); }
    return li;
  }));
}

function play(song) {
  current = song;
  say();
  $('results').hidden = true; $('who').hidden = true; $('popular').hidden = true; $('now').hidden = false;
  document.body.classList.remove('home');
  $('title').textContent = song.title;
  $('artist').textContent = [song.artist, song.album].filter(Boolean).join(', ');
  $('art').hidden = !song.art;
  if (song.art) $('art').src = song.art;
  drawLinks();
  $('share').textContent = 'Copy a link anyone can play';
  document.title = `${song.title} · Passalong`;
  history.replaceState(null, '', `?url=${encodeURIComponent(song.source)}${song.byHand ? `&v=${song.video}` : ''}`);
  tint(song.art);
  drawShelf();
  $('audio').pause();
  if (song.video) playVideo(song); else playPreview(song, '');
  scrollTo({ top: 0 });
}

/** Each visitor's own choice, kept in their browser. Folds away once made. */
function drawPicker(open = !myApp) {
  $('picker').hidden = !open; $('change').hidden = !myApp;
  $('appname').textContent = PLATFORMS.find(([id]) => id === myApp)?.[1] ?? '';
  $('apps').replaceChildren(...PLATFORMS.map(([id, name]) => {
    const b = el('button', { type: 'button', textContent: name, onclick: () => {
      myApp = id; write('myapp', id); drawPicker(); $('change').focus();
      if (current) drawLinks();
    } });
    b.setAttribute('aria-pressed', id === myApp);
    return b;
  }));
}

function drawLinks() {
  const mine = myApp;
  const l = current?.links.find((x) => x.id === mine);
  if (l) { $('open').href = l.url; $('open').textContent = `${l.exact ? 'Open' : 'Find it'} in ${l.name}`; }
  $('open').hidden = !l;
  $('links').replaceChildren(...(current?.links ?? []).filter((x) => x.id !== mine).map((x) => el('li', {},
    el('a', { href: x.url, target: '_blank', rel: 'noopener' }, x.name, el('span', { textContent: x.exact ? 'Open song' : 'Search' })))));
}

function next() {
  const i = songs.findIndex((s) => s.id === current?.id);
  if (i >= 0 && songs[i + 1]) play(songs[i + 1]);
}

function loadApi() {
  api ??= new Promise((ok, no) => {
    window.onYouTubeIframeAPIReady = ok;
    document.head.append(el('script', { src: 'https://www.youtube.com/iframe_api', onerror: () => { api = null; no(); } }));
  });
  return api;
}

async function playVideo(song) {
  $('video').hidden = false; $('sleeve').hidden = true; $('audio').hidden = true;
  $('attach').hidden = true;
  $('how').textContent = 'Full song, playing from YouTube';
  try { await loadApi(); } catch { return current === song && playPreview(song, 'YouTube’s player couldn’t load.'); }
  if (current !== song) return;
  // A fresh player per song keeps a late error from one song off the next.
  player?.destroy();
  $('video').replaceChildren(el('div', { id: 'yt' }));
  player = new YT.Player('yt', {
    host: 'https://www.youtube-nocookie.com', videoId: song.video, width: '100%', height: '100%',
    playerVars: { autoplay: 1, playsinline: 1, rel: 0 },
    events: {
      onStateChange: (e) => { if (e.data === 0 && current === song) next(); },
      onError: () => { if (current === song) playPreview(song, 'YouTube won’t play this one outside its own site.'); },
    },
  });
}

function playPreview(song, why) {
  player?.destroy(); player = null;
  $('video').hidden = true; $('sleeve').hidden = false;
  $('audio').hidden = !song.preview;
  $('how').textContent = `${why} ${song.preview ? `30-second preview from ${song.previewFrom ?? 'Apple Music'}.` : 'There’s no preview for this one.'}`.trim();
  $('tap').hidden = !song.preview;
  $('attach').hidden = false; $('yturl').value = '';
  $('find').href = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${song.title} ${song.artist}`)}`;
  if (song.preview) { $('audio').src = song.preview; $('audio').play().catch(() => { /* phones may want a tap: the button on the cover is showing */ }); }
}

/** Colours the page from the cover, keeping the text readable. */
function tint(src) {
  const set = (r, g, b) => {
    const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    const s = document.documentElement.style;
    s.setProperty('--bg', `rgb(${r} ${g} ${b})`);
    s.setProperty('--ink', L > 0.2 ? '#1d1320' : '#ffffff');
  };
  if (!src) return set(29, 19, 32);
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onerror = () => { if (current?.art === src) set(29, 19, 32); };
  img.onload = () => {
    if (current?.art !== src) return;
    try {
      const c = Object.assign(document.createElement('canvas'), { width: 32, height: 32 });
      const x = c.getContext('2d');
      x.drawImage(img, 0, 0, 32, 32);
      const d = x.getImageData(0, 0, 32, 32).data, bins = new Map();
      for (let i = 0; i < d.length; i += 4) {
        const [r, g, b] = [d[i], d[i + 1], d[i + 2]];
        const k = `${r >> 5},${g >> 5},${b >> 5}`;
        const bin = bins.get(k) ?? [0, 0, 0, 0, 0];
        const w = 1 + (Math.max(r, g, b) - Math.min(r, g, b)) / 32; // favour colour over grey
        bins.set(k, [bin[0] + w, bin[1] + r, bin[2] + g, bin[3] + b, bin[4] + 1]);
      }
      const [, r, g, b, n] = [...bins.values()].sort((p, q) => q[0] - p[0])[0];
      set(Math.round(r / n), Math.round(g / n), Math.round(b / n));
    } catch { set(29, 19, 32); }
  };
  img.src = src;
}

// Phones only let a player start later by itself if it was first started by a tap.
const SILENCE = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==';
function unlockSound() {
  if (!$('audio').paused) return;
  $('audio').src = SILENCE;
  $('audio').play().catch(() => {});
}
$('tap').onclick = () => $('audio').play().catch(() => say('The preview didn’t load. Try again, or open the song in your music app.'));
$('audio').onplay = () => { if ($('audio').src !== SILENCE) $('tap').hidden = true; };
$('audio').onpause = () => { if (current?.preview && $('audio').src !== SILENCE) $('tap').hidden = false; };
// An empty box offers to paste, a filled one to play.
const label = () => { $('go').textContent = $('q').value.trim() || !navigator.clipboard?.readText ? 'Play' : 'Paste'; };
$('q').oninput = label;
$('form').onsubmit = async (e) => {
  e.preventDefault();
  if ($('q').value.trim()) { unlockSound(); return submit($('q').value); }
  if (!navigator.clipboard?.readText) return $('q').focus();
  try {
    const copied = navigator.clipboard.readText(); // must start inside the tap
    unlockSound();
    const text = (await copied).trim().slice(0, 500);
    if (!text) return say('Nothing is copied yet. Copy a song link first, then tap Paste.');
    $('q').value = text;
    submit(text);
  } catch {
    say('Press and hold in the box, then choose Paste.');
    $('q').focus();
  }
};
label();
$('q').onpaste = () => setTimeout(() => { if (/spotify[:.]|youtu\.?be|music\.apple|deezer/.test($('q').value)) submit($('q').value); });
$('attach').onsubmit = (e) => {
  e.preventDefault();
  const v = videoId($('yturl').value);
  if (!v) return say('That isn’t a YouTube video link. On YouTube, use Share, then Copy link.');
  attach(current, v); add(current); play(current);
};
$('audio').onended = () => { if ($('audio').src !== SILENCE) next(); };
// Deezer's preview addresses expire, so a saved song may need a fresh one. Try once.
$('audio').onerror = async () => {
  const song = current;
  if (!song || song.retried) return;
  song.retried = true;
  const fresh = await find(song.source, song).catch(() => null);
  if (current !== song || !fresh?.preview || fresh.preview === song.preview) return;
  Object.assign(song, { preview: fresh.preview, previewFrom: fresh.previewFrom }); save();
  $('audio').src = song.preview;
};
myApp = PLATFORMS.some(([id]) => id === read('myapp')) ? read('myapp') : '';
$('change').onclick = () => { drawPicker($('picker').hidden); $('apps').querySelector('[aria-pressed=true]').focus(); };
drawPicker();
$('ytkey').value = read('ytkey');
$('ytkey').onchange = () => write('ytkey', $('ytkey').value.trim());
$('art').onerror = () => { $('art').hidden = true; };
$('clear').onclick = () => { songs = []; save(); drawShelf(); };
$('share').onclick = async () => {
  try { await navigator.clipboard.writeText(location.href); $('share').textContent = 'Link copied'; }
  catch { say(`Copy this link: ${location.href}`); }
};

drawShelf();
// Opened from a shared link, or from the phone's share sheet (which may use any of these).
const p = new URLSearchParams(location.search);
const shared = [p.get('url'), p.get('text'), p.get('title')].find((v) => v && /spotify|youtu|music\.apple|deezer/.test(v));
const sharedVideo = /^[\w-]{11}$/.test(p.get('v') ?? '') ? p.get('v') : undefined;
if (shared) submit(shared, sharedVideo);
else {
  popularSongs({ fetch: webFetch }).then((list) => {
    if (!list.length || current) return;
    $('chart').replaceChildren(...list.map((s) => el('li', {}, el('button', { type: 'button', onclick: () => { unlockSound(); submit(s.link); } },
      el('img', { src: s.art, alt: '' }), el('b', { textContent: s.title }), el('small', { textContent: s.artist })))));
    $('popular').hidden = false;
  }).catch((e) => console.warn(e));
}
