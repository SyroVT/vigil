// The pieces the Reze pictures are drawn with: daisies, butterflies, smoke, water, all in flat colour with a heavy ink line.
const INK = '#0b0716', TAU = Math.PI * 2;
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const lerp = (a, b, t) => a + (b - a) * t;
function petalPath(l, w, r) {
  // Starts at the heart, swells past the middle, ends in a soft two-notched tip.
  const k = (r() - .5) * w * .5, p = new Path2D(); p.moveTo(-w * .16, 0);
  p.bezierCurveTo(-w * .34, -l * .25, -w * .60 + k * .3, -l * .55, -w * .47 + k, -l * .87);
  p.quadraticCurveTo(-w * .40 + k, -l * .99, -w * .19 + k, -l * .985); p.quadraticCurveTo(-w * .10 + k, -l * .945, -w * .02 + k, -l); p.quadraticCurveTo(w * .10 + k, -l * .95, w * .20 + k, -l * .99);
  p.quadraticCurveTo(w * .43 + k, -l * .98, w * .48 + k, -l * .85); p.bezierCurveTo(w * .58 + k * .3, -l * .52, w * .33, -l * .24, w * .16, 0); p.closePath(); return p;
}
function petal(c, l, w, r, o = {}) {
  const p = petalPath(l, w, r), lw = o.line ?? Math.max(1.2, w * .055); c.lineJoin = 'round';
  c.fillStyle = o.fill || '#fbf8ff'; c.fill(p); c.save(); c.clip(p);
  c.fillStyle = o.shade || '#b7a4e6'; c.beginPath(); c.moveTo(w, 0); c.lineTo(w, -l * 1.1); c.lineTo(w * .30, -l * 1.02); c.bezierCurveTo(w * .30, -l * .7, w * .02, -l * .45, -w * .02, 0); c.fill();
  c.fillStyle = o.deep || '#6f55b8'; c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w, -l * .16); c.quadraticCurveTo(0, -l * (.26 + r() * .08), w, -l * .30); c.lineTo(w, 0); c.fill();
  c.strokeStyle = o.ink || INK; c.lineCap = 'round';
  for (let i = 0; i < 9; i++) { const x = (i / 8 - .5) * w * .8, a = -l * (.05 + r() * .08), b = -l * (.30 + r() * .34); c.lineWidth = w * (.012 + r() * .018); c.beginPath(); c.moveTo(x * .35, a); c.quadraticCurveTo(x * .9, (a + b) / 2, x * 1.02, b); c.stroke(); }
  for (let i = 0; i < 4; i++) { const x = (r() - .5) * w * .6; c.lineWidth = w * .014; c.beginPath(); c.moveTo(x, -l * (.93 - r() * .05)); c.lineTo(x * .96, -l * (.70 + r() * .1)); c.stroke(); }
  c.restore(); c.strokeStyle = o.ink || INK; c.lineWidth = lw; c.stroke(p);
}
function heart(c, R, r, o = {}) {
  c.fillStyle = INK; c.beginPath(); c.arc(0, 0, R * 1.05, 0, TAU); c.fill();
  c.fillStyle = o.a || '#f07a2b'; c.beginPath(); c.arc(0, 0, R * .97, 0, TAU); c.fill(); c.fillStyle = o.b || '#ffb03b'; c.beginPath(); c.arc(-R * .10, -R * .12, R * .76, 0, TAU); c.fill(); c.fillStyle = o.c || '#ffe28a'; c.beginPath(); c.arc(-R * .18, -R * .22, R * .42, 0, TAU); c.fill();
  // Florets in the spiral a real daisy grows them in.
  const n = o.n || 260; for (let i = 0; i < n; i++) { const d = Math.sqrt(i / n) * R * .95, a = i * 2.39996, s = R * (.018 + .026 * d / R); c.fillStyle = d > R * .62 ? '#7a2a16' : '#b8501a'; c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, s, 0, TAU); c.fill(); }
}
function daisy(c, x, y, R, r, o = {}) {
  c.save(); c.translate(x, y); c.rotate(o.turn || 0); if (o.squash) c.scale(1, o.squash);
  for (const [n, l, w, off] of o.rows || [[17, 1, .27, 0], [15, .86, .25, .5]]) { const order = Array.from({ length: n }, (_, i) => i).sort(() => r() - .5); for (const i of order) { c.save(); c.rotate((i + off) / n * TAU + (r() - .5) * .08); petal(c, R * l * (.94 + r() * .1), R * w * (.92 + r() * .16), r, o); c.restore(); } }
  heart(c, R * (o.heart || .23), r, o); c.restore();
}
function butterfly(c, x, y, s, rot, o = {}) {
  const A = o.a || '#8d62e0', B = o.b || '#d9c6ff', D = o.d || INK, f = o.fold ?? 1; c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.lineJoin = 'round';
  for (const m of [-1, 1]) { c.save(); c.scale(m * (m < 0 ? f : 1), 1);
    const up = new Path2D('M3 -4C14 -34 44 -58 66 -52C78 -48 72 -26 60 -10C50 2 24 6 3 2Z'), lo = new Path2D('M3 2C22 4 46 8 50 22C54 36 44 42 40 40C40 50 34 58 30 56C18 50 6 26 3 8Z');
    for (const p of [lo, up]) { c.fillStyle = D; c.fill(p); c.lineWidth = 3; c.strokeStyle = D; c.stroke(p); }
    c.fillStyle = A; c.fill(new Path2D('M8 -6C20 -30 42 -46 58 -44C60 -38 40 -14 8 -6Z')); c.fill(new Path2D('M10 -2C30 -8 52 -20 60 -32C62 -20 48 0 10 -2Z')); c.fill(new Path2D('M8 7C24 8 40 14 42 24C36 30 18 20 8 7Z')); c.fill(new Path2D('M8 14C16 26 28 34 34 36C34 44 30 48 28 46C20 40 12 28 8 14Z'));
    c.fillStyle = B; c.fill(new Path2D('M14 -10C24 -26 40 -38 50 -38C46 -28 32 -16 14 -10Z')); c.fill(new Path2D('M14 10C24 12 34 17 36 22C28 24 20 18 14 10Z'));
    c.fillStyle = '#fff'; for (const [a, b, q] of [[64, -44, 2.2], [66, -36, 1.8], [64, -27, 1.6], [46, 30, 1.7], [38, 46, 1.6]]) { c.beginPath(); c.arc(a, b, q, 0, TAU); c.fill(); } c.restore(); }
  c.fillStyle = D; c.beginPath(); c.ellipse(0, 2, 3.4, 17, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(0, -15, 4.2, 0, TAU); c.fill(); c.strokeStyle = D; c.lineWidth = 1.6; c.lineCap = 'round'; for (const m of [-1, 1]) { c.beginPath(); c.moveTo(m, -18); c.quadraticCurveTo(m * 6, -32, m * 15, -38); c.stroke(); c.beginPath(); c.arc(m * 15, -38, 2, 0, TAU); c.fill(); } c.restore();
}
// A bank of cel smoke: puffs drawn dark to light, each layer pulled towards the light.
function smoke(c, puffs, cols, lx, ly, line) {
  c.fillStyle = INK; for (const [x, y, q] of puffs) { c.beginPath(); c.arc(x, y, q + line, 0, TAU); c.fill(); }
  cols.forEach((col, k) => { c.fillStyle = col; for (const [x, y, q] of puffs) { const d = Math.hypot(lx - x, ly - y) || 1, m = k * q * .17, s = q * (1 - k * .19); c.beginPath(); c.arc(x + (lx - x) / d * m, y + (ly - y) / d * m, s, 0, TAU); c.fill(); } });
}
function dots(c, x0, y0, x1, y1, step, size, col) { c.fillStyle = col; let row = 0; for (let y = y0; y < y1; y += step * .5, row++) for (let x = x0 + (row & 1) * step * .5; x < x1; x += step) { const s = size(x, y); if (s > .25) { c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill(); } } }
