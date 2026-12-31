// Keeps dock icons sharp at every size. Left alone, the browser halves a picture and then stretches the half, so an icon goes soft
// and hard again as it swells. Here each size is made from the full picture, one picture pixel for each screen pixel.
const ICON = 42, GROW = 1.34;

// Resizes RGBA pixels with a cubic filter. Colour is weighted by alpha, so see-through edges do not pick up a dark rim.
function resample(src, w, h, W, H) {
  const cubic = x => { x = Math.abs(x); return x < 1 ? 1.5 * x ** 3 - 2.5 * x ** 2 + 1 : x < 2 ? -.5 * x ** 3 + 2.5 * x ** 2 - 4 * x + 2 : 0; };
  const plan = (n, N) => { const k = n / N, wide = Math.max(1, k); return Array.from({ length: N }, (_, i) => { const mid = (i + .5) * k - .5, a = []; let sum = 0; for (let j = Math.ceil(mid - 2 * wide); j <= mid + 2 * wide; j++) { const v = cubic((j - mid) / wide); if (v) { a.push([Math.min(n - 1, Math.max(0, j)), v]); sum += v; } } return a.map(([j, v]) => [j, v / sum]); }); };
  const across = plan(w, W), down = plan(h, H), mid = new Float32Array(W * h * 4), out = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4; for (const [j, v] of across[x]) { const s = (y * w + j) * 4, a = src[s + 3] * v; mid[o] += src[s] * a; mid[o + 1] += src[s + 1] * a; mid[o + 2] += src[s + 2] * a; mid[o + 3] += a; } }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let r = 0, g = 0, b = 0, a = 0; for (const [j, v] of down[y]) { const s = (j * W + x) * 4; r += mid[s] * v; g += mid[s + 1] * v; b += mid[s + 2] * v; a += mid[s + 3] * v; } if (a > 0) { const o = (y * W + x) * 4; out[o] = r / a; out[o + 1] = g / a; out[o + 2] = b / a; out[o + 3] = a; } }
  return out;
}
// The whole number of screen pixels an icon should cover, and the exact scale that gives it.
const fitSize = (z, dpr) => { const px = Math.round(ICON * dpr * z); return { px, z: px / (ICON * dpr) }; };
// How large a picture to ask Windows for: enough for the biggest hover on this screen.
const askSize = dpr => Math.max(96, Math.ceil(ICON * dpr * GROW / 32) * 32);

const pictures = new Map(); // picture -> its pixels, and each size made from it so far
function paint(cv, px) {
  const p = pictures.get(cv.src); if (!p || !p.data || cv.width === px && cv.done) return;
  let s = p.sizes.get(px); if (!s) { const k = px / Math.max(p.w, p.h), w = Math.max(1, Math.round(p.w * k)), h = Math.max(1, Math.round(p.h * k)); p.sizes.set(px, s = new ImageData(resample(p.data, p.w, p.h, w, h), w, h)); }
  cv.width = cv.height = px; cv.getContext('2d').putImageData(s, (px - s.width) >> 1, (px - s.height) >> 1); cv.done = true;
}
function crispPicture(src) {
  const cv = document.createElement('canvas'); cv.src = src; cv.px = fitSize(1, devicePixelRatio).px; let p = pictures.get(src);
  if (!p) {
    pictures.set(src, p = { sizes: new Map() }); const img = new Image(); img.src = src;
    p.ready = img.decode().then(() => { const c = document.createElement('canvas'); p.w = c.width = img.naturalWidth; p.h = c.height = img.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); p.data = g.getImageData(0, 0, p.w, p.h).data; }).catch(() => pictures.delete(src));
  }
  if (p.data) paint(cv, cv.px); else p.ready.then(() => paint(cv, cv.px)); return cv;
}
// Sets how far a tile has swollen, and gives it a picture made for that size.
function swell(tile, want) {
  const { px, z } = fitSize(want, devicePixelRatio); tile.style.setProperty('--z', z);
  const cv = tile.querySelector('.app canvas'); if (cv) { cv.px = px; paint(cv, px); }
}
if (typeof module !== 'undefined') module.exports = { resample, fitSize, askSize };
