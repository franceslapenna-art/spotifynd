// Stand-in answers from the outside services.
export const LINK = 'https://open.spotify.com/track/4PTG3Z6ehGkBFwjybzWkR8';
export const appleTrack = { kind: 'song', trackId: 5, trackName: 'Rock & Roll', artistName: 'The Band', collectionName: 'First Album', trackTimeMillis: 213500, previewUrl: 'https://audio-ssl.itunes.apple.com/p.m4a', trackViewUrl: 'https://music.apple.com/us/album/x/1?i=5', artworkUrl60: 'https://a/right60', artworkUrl100: 'https://a/100x100bb.jpg' };
const karaoke = { ...appleTrack, artistName: 'Karaoke Crew', artworkUrl60: 'https://a/wrong60' };
const dz = { id: 1, title: 'Rock & Roll', duration: 213, link: 'https://www.deezer.com/track/1', preview: 'https://d/p.mp3', artist: { name: 'The Band' }, album: { title: 'First Album', cover_small: 'https://d/right' } };
const yt = (videoId, title, channelTitle) => ({ id: { videoId }, snippet: { title, channelTitle } });
export const videos = [yt('aaaaaaaaaaa', 'Rock &amp; Roll (Karaoke) The Band', 'SingKing'), yt('bbbbbbbbbbb', 'Another Song', 'The Band'), yt('dQw4w9WgXcQ', 'The Band - Rock &amp; Roll (Official Video)', 'TheBandVEVO')];
export const covers = async (_, list) => list.map((c) => (c.includes('right') ? 3 : 60));
export function fake({ deezer = true, youtube = true, spotify = true, apple = true, video = 'The Band - Rock & Roll (Official Video)' } = {}) {
  const calls = [];
  const f = async (u) => {
    calls.push(String(u));
    const { hostname: h, pathname } = new URL(u);
    if (h === 'open.spotify.com' && spotify) return Response.json({ title: 'Rock & Roll - Remastered 2011', iframe_url: `https://open.spotify.com/embed/track/${LINK.split('/').pop()}?x`, thumbnail_url: `https://image-cdn-ak.spotifycdn.com/image/${'ab'.repeat(20)}` });
    if (h === 'www.youtube.com') return Response.json({ title: video, author_name: 'TheBandVEVO' });
    if (h === 'api.deezer.com' && deezer) return Response.json(pathname !== '/track/1' ? { data: [dz] } : dz);
    if (h === 'www.googleapis.com' && youtube) return Response.json({ items: videos });
    if (h === 'itunes.apple.com' && apple) return Response.json({ results: [karaoke, appleTrack] });
    return new Response('', { status: 503 });
  };
  f.calls = calls;
  return f;
}
