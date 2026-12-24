// Stand-in answers from the outside services.
const T = '4PTG3Z6ehGkBFwjybzWkR8';
export const LINK = `https://open.spotify.com/track/${T}`;
export const page = `<meta property="og:title" content="Rock &amp; Roll"/><meta property="og:description" content="The Band · First Album · Song · 1987"/><meta property="og:image" content="https://i.scdn.co/image/x"/><meta name="music:duration" content="213"/>`;
export const appleTrack = { kind: 'song', trackId: 5, trackName: 'Rock & Roll', artistName: 'The Band', collectionName: 'First Album', trackTimeMillis: 213500, previewUrl: 'https://audio-ssl.itunes.apple.com/p.m4a', trackViewUrl: 'https://music.apple.com/us/album/x/1?i=5', artworkUrl100: 'https://is1-ssl.mzstatic.com/a/100x100bb.jpg' };
const dz = { id: 1, title: 'Rock & Roll', duration: 213, link: 'https://www.deezer.com/track/1', artist: { name: 'The Band' }, album: { title: 'First Album' } };
const yt = (videoId, title, channelTitle) => ({ id: { videoId }, snippet: { title, channelTitle } });
export const videos = [yt('aaaaaaaaaaa', 'Rock &amp; Roll (Karaoke) The Band', 'SingKing'), yt('bbbbbbbbbbb', 'Another Song', 'The Band'), yt('dQw4w9WgXcQ', 'The Band - Rock &amp; Roll (Official Video)', 'TheBandVEVO')];
export function fake({ deezer = true, youtube = true, spotify = true, apple = true } = {}) {
  const calls = [];
  const f = async (u) => {
    calls.push(String(u));
    const { hostname: h, pathname } = new URL(u);
    if (h === 'spotify.link') return new Response(null, { status: 307, headers: { location: pathname === '/evil' ? 'https://evil.test/' : `${LINK}?si=1` } });
    if (h === 'open.spotify.com' && spotify) return pathname === '/oembed' ? Response.json({ title: 'Rock & Roll' }) : new Response(page);
    if (h === 'api.deezer.com' && deezer) return Response.json(pathname === '/search' ? { data: [dz] } : dz);
    if (h === 'www.googleapis.com' && youtube) return Response.json({ items: videos });
    if (h === 'itunes.apple.com' && apple) return Response.json({ results: [{ ...appleTrack, artistName: 'Karaoke Crew' }, appleTrack] });
    return new Response('', { status: 503 });
  };
  f.calls = calls;
  return f;
}
