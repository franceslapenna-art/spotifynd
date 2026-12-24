// The parts of a lookup that only a browser can do.

/** fetch, except for Deezer, which web pages may only read through a script tag (JSONP). */
export function webFetch(url, options) {
  return new URL(url).hostname === 'api.deezer.com' ? jsonp(url) : fetch(url, options);
}

let n = 0;
function jsonp(url) {
  return new Promise((ok, no) => {
    const name = `deezer${++n}`;
    const s = document.createElement('script');
    const end = (f, v) => { clearTimeout(timer); s.remove(); window[name] = () => {}; f(v); };
    const timer = setTimeout(() => end(no, new Error('Deezer took too long')), 8000);
    window[name] = (data) => end(ok, { ok: true, json: async () => data });
    s.onerror = () => end(no, new Error('Deezer didn’t answer'));
    s.src = `${url}${url.includes('?') ? '&' : '?'}output=jsonp&callback=${name}`;
    document.head.append(s);
  });
}

const N = 12;
async function pixels(src) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = src;
  await Promise.race([img.decode(), new Promise((_, no) => setTimeout(no, 6000, new Error('slow cover')))]);
  const x = Object.assign(document.createElement('canvas'), { width: N, height: N }).getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, 0, 0, N, N);
  return x.getImageData(0, 0, N, N).data;
}

/** How different each cover is from `art`: 0 is identical, 255 is black against white. */
export async function compareCovers(art, covers) {
  const want = await pixels(art).catch(() => null);
  if (!want) return [];
  return Promise.all(covers.map(async (c) => {
    try {
      const got = await pixels(c);
      let sum = 0;
      for (let i = 0; i < got.length; i++) if (i % 4 < 3) sum += Math.abs(got[i] - want[i]);
      return sum / (N * N * 3);
    } catch { return Infinity; }
  }));
}
