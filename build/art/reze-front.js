// In front of the water: the near edge of the pool, someone sitting on it with their back to us, a web with a butterfly in it.
(() => {
  const P = d => new Path2D(d), c = O, r = rng(311), L = (p, w = 4, col = INK) => { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(p); }, F = (p, col) => { c.fillStyle = col; c.fill(p); };
  const clip = (p, f) => { c.save(); c.clip(p); f(); c.restore(); };
  const EDGE = 1352;
  c.fillStyle = INK; c.fillRect(0, EDGE - 6, W, 100); c.fillStyle = '#a48fe0'; c.fillRect(0, EDGE - 1, W, 13); c.fillStyle = '#4a3786'; c.fillRect(0, EDGE + 12, W, 9); c.fillStyle = '#261a52'; c.fillRect(0, EDGE + 21, W, 80);
  c.strokeStyle = '#150d33'; c.lineWidth = 3; c.beginPath(); for (let x = -300; x < W + 300; x += 74) { c.moveTo(W / 2 + (x - W / 2) * .97, EDGE + 21); c.lineTo(W / 2 + (x - W / 2) * 1.10, H); } c.moveTo(0, EDGE + 52); c.lineTo(W, EDGE + 52); c.stroke();
  const pool = c.createRadialGradient(1700, EDGE, 20, 1700, EDGE, 700); pool.addColorStop(0, 'rgba(255,214,190,.35)'); pool.addColorStop(1, 'rgba(255,214,190,0)'); c.fillStyle = pool; c.fillRect(900, EDGE - 1, 1660, 90);

  c.save(); c.translate(2150, EDGE + 22); c.scale(1.12, 1.12);
  const SK = ['#8b62a8', '#d9a5bd', '#ffe3d3'], HR = ['#1c1036', '#3a2370', '#7b57c9'], SH = ['#8f7fd0', '#cfc3f4', '#ffffff'];
  // Shadow on the deck
  c.fillStyle = 'rgba(8,4,20,.6)'; c.beginPath(); c.ellipse(40, 14, 220, 20, 0, 0, TAU); c.fill();
  // Arms, propped behind
  const armL = P('M-78 -252C-96 -246 -106 -226 -112 -196C-120 -158 -130 -118 -140 -78C-146 -52 -152 -28 -157 -8C-170 -4 -184 4 -186 11C-178 15 -166 14 -156 13C-148 15 -134 15 -130 10C-130 2 -132 -8 -130 -18C-122 -52 -106 -94 -94 -132C-86 -160 -76 -190 -70 -214Z');
  const armR = P('M78 -252C97 -245 108 -224 113 -194C120 -156 131 -118 142 -80C148 -54 154 -30 158 -9C172 -5 186 3 188 11C180 15 168 14 158 13C150 15 136 15 131 10C132 2 134 -8 131 -20C122 -54 106 -96 94 -134C86 -162 76 -190 70 -214Z');
  // Shorts and hips
  const hips = P('M-70 -96C-86 -78 -108 -44 -110 0C-112 14 -40 14 0 9C40 14 112 14 110 0C108 -44 86 -78 70 -96Z');
  F(hips, '#1a1030'); clip(hips, () => { F(P('M-120 -100L-60 -100C-84 -60 -92 -30 -92 20L-120 20Z'), '#5a3fa0'); L(P('M0 -84C-3 -50 -2 -20 0 10'), 3); L(P('M-60 -60C-50 -56 -44 -50 -40 -42M-66 -30C-54 -30 -44 -26 -36 -18M60 -56C50 -52 46 -46 42 -38M66 -26C54 -26 46 -22 40 -14'), 2.4, '#0b0716'); }); L(hips, 5);
  // Neck and shoulders
  const back = P('M-29 -340C-29 -294 -31 -282 -40 -274C-56 -264 -76 -260 -86 -246C-94 -232 -90 -206 -80 -196L80 -196C90 -206 94 -232 86 -246C76 -260 56 -264 40 -274C31 -282 29 -294 29 -340Z');
  for (const p of [armL, armR, back]) L(p, 10);
  for (const [a, m] of [[armL, 1], [armR, -1]]) { F(a, SK[1]); clip(a, () => { if (m > 0) { F(P('M-60 -260L-78 -200C-92 -150 -112 -90 -124 -40L-128 20L-60 20Z'), SK[0]); F(P('M-70 -270C-104 -250 -112 -220 -120 -184C-130 -130 -146 -80 -162 -10L-200 10L-200 -270Z'), SK[2]); } else { F(P('M88 -270C104 -220 112 -170 126 -120C138 -70 146 -40 150 20L220 20L220 -270Z'), SK[0]); F(P('M70 -240C80 -232 88 -214 92 -196C98 -170 104 -146 112 -120L96 -130L66 -210Z'), SK[2]); } L(P(m > 0 ? 'M-172 6L-162 2M-164 10L-152 4M-154 11L-144 5M-126 -92C-122 -96 -118 -98 -114 -98' : 'M174 6L164 2M166 10L154 4M156 11L146 5M126 -92C122 -96 118 -98 114 -98'), 2.2); }); }
  F(back, SK[1]); clip(back, () => { F(P('M4 -320C6 -280 18 -262 50 -250C66 -240 72 -220 70 -190L110 -190L110 -320Z'), SK[0]); F(P('M-34 -320L-14 -320C-16 -290 -24 -272 -46 -260C-64 -252 -74 -238 -76 -200L-110 -200L-110 -290Z'), SK[2]); L(P('M-2 -262C-3 -248 -3 -240 -1 -230M-50 -238C-42 -232 -36 -224 -34 -212M50 -238C42 -232 36 -224 34 -212'), 2.4, '#6a4488'); }); L(P('M-79 -198C-83 -210 -84 -220 -82 -230M79 -198C83 -210 84 -220 82 -230'), 3);
  // Sleeveless top
  const top = P('M-68 -256C-60 -254 -54 -254 -50 -257C-44 -236 -26 -224 0 -223C26 -224 44 -236 50 -257C54 -254 60 -254 68 -256C66 -232 72 -212 84 -196C82 -166 72 -144 68 -124C67 -106 76 -90 86 -72C50 -60 -46 -62 -86 -72C-76 -90 -67 -106 -68 -124C-72 -144 -82 -166 -84 -196C-72 -212 -66 -232 -68 -256Z');
  F(top, SH[1]); clip(top, () => { F(P('M10 -230C22 -190 26 -150 20 -110C18 -96 20 -80 26 -60L110 -60L110 -260L48 -262C44 -244 30 -232 10 -230Z'), SH[0]); F(P('M-100 -262L-54 -262C-56 -230 -52 -190 -50 -160C-48 -124 -52 -100 -56 -60L-100 -60Z'), SH[2]);
    F(P('M40 -190C52 -150 56 -120 50 -70L100 -60L100 -240Z'), '#6b59b4'); L(P('M-2 -214C-6 -180 -4 -140 -8 -96M-40 -196C-34 -176 -24 -166 -14 -160M44 -190C36 -172 26 -164 18 -160M-66 -124C-52 -118 -44 -110 -36 -98M66 -122C54 -116 46 -108 40 -98M-58 -92C-46 -90 -38 -88 -30 -84M-30 -128C-22 -120 -18 -112 -16 -104'), 2.6, '#4b3a86'); }); L(top, 5);
  // The choker, and the pin on its ring
  const ck = P('M-34 -303C-18 -293 18 -293 34 -303L36 -282C18 -271 -18 -271 -36 -282Z'); F(ck, '#0d0819'); L(ck, 4.5); L(P('M-29 -296C-16 -287 4 -286 14 -288'), 2.4, '#9a7be8');
  F(P('M-34 -298L-50 -301L-51 -288L-35 -285Z'), '#b9b2d6'); L(P('M-34 -298L-50 -301L-51 -288L-35 -285Z'), 3.4); L(P('M-50 -294C-60 -295 -66 -290 -68 -284'), 7); L(P('M-50 -294C-60 -295 -66 -290 -68 -284'), 3, '#e9e4ff'); c.save(); c.translate(-72, -266); c.rotate(.25); for (const [w, q] of [[11, INK], [5.5, '#e9e4ff']]) { c.beginPath(); c.ellipse(0, 0, 14, 18, 0, 0, TAU); c.strokeStyle = q; c.lineWidth = w; c.stroke(); } c.restore();
  // Head, tipped back a little towards the light
  c.save(); c.translate(0, -322); c.rotate(-.10);
  F(P('M-52 -40C-60 -44 -66 -38 -64 -28C-62 -18 -56 -12 -50 -14Z'), SK[2]); L(P('M-52 -40C-60 -44 -66 -38 -64 -28C-62 -18 -56 -12 -50 -14Z'), 4);
  const hair = P('M0 -142C-40 -143 -66 -116 -66 -78C-67 -60 -64 -48 -61 -38C-62 -24 -66 -14 -74 -4C-62 -4 -54 -9 -49 -16C-48 -6 -52 4 -58 12C-44 10 -36 2 -32 -6C-30 4 -31 12 -35 20C-20 16 -12 8 -8 0C-2 8 6 14 18 17C14 10 14 2 15 -5C22 3 32 9 46 10C40 3 38 -6 39 -14C46 -7 56 -3 70 -5C62 -14 59 -26 61 -38C66 -52 67 -66 66 -80C64 -118 40 -142 0 -142Z');
  const wisp = (d, col) => { const p = P(d); L(p, 5); F(p, col); };
  wisp('M58 -22C70 -14 84 -14 98 -22C88 -6 70 -2 56 -8Z', HR[0]); wisp('M60 -44C72 -36 84 -36 94 -40C86 -28 72 -24 60 -30Z', HR[1]);
  L(hair, 9); F(hair, HR[0]); clip(hair, () => {
    F(P('M-70 -150C-20 -160 30 -140 34 -110C10 -122 -14 -112 -26 -84C-36 -60 -36 -30 -44 4L-90 20L-90 -150Z'), HR[1]); F(P('M-72 -80C-66 -116 -44 -134 -14 -136C-32 -124 -44 -104 -48 -84C-52 -62 -52 -44 -58 -22L-80 0Z'), HR[2]); F(P('M-60 -92C-56 -108 -46 -120 -34 -126C-44 -112 -50 -98 -54 -80Z'), '#cdb4ff');
    let s = ''; for (let i = 0; i < 26; i++) { const x = -60 + i * 4.8; s += `M${(x * .35).toFixed(1)} -140C${(x * 1.0).toFixed(1)} -118 ${(x * 1.12).toFixed(1)} -80 ${(x * .5).toFixed(1)} -46`; } L(P(s), 1.5, 'rgba(11,7,22,.6)'); L(P('M-56 -30C-52 -20 -50 -16 -49 -14M-34 -30C-33 -18 -32 -12 -32 -6M-10 -26C-9 -14 -8 -8 -8 0M14 -26C14 -16 15 -10 15 -5M38 -32C38 -24 38 -18 39 -14'), 3); });
  L(hair, 5);
  // The knot, tied low, with ends escaping
  wisp('M-28 -50C-40 -44 -50 -46 -58 -54C-54 -40 -40 -32 -24 -36Z', HR[1]); wisp('M-14 -34C-20 -22 -30 -18 -40 -20C-32 -10 -14 -12 -4 -28Z', HR[2]); wisp('M20 -36C28 -26 38 -22 48 -26C42 -14 22 -14 10 -28Z', HR[1]); wisp('M-31 -72C-40 -72 -48 -78 -52 -86C-52 -72 -42 -62 -31 -62Z', HR[2]); 
  const bun = P('M4 -92C-16 -100 -38 -86 -35 -62C-36 -44 -20 -28 0 -31C20 -24 40 -40 37 -60C44 -78 26 -96 4 -92Z'); F(bun, HR[0]); clip(bun, () => { F(P('M-40 -100L16 -100C-6 -84 -12 -60 -6 -28L-40 -28Z'), HR[1]); F(P('M-38 -84C-30 -96 -14 -100 0 -97C-18 -86 -26 -70 -26 -50L-40 -50Z'), HR[2]); L(P('M-20 -90C2 -86 20 -72 22 -50M-32 -66C-14 -74 8 -66 14 -40M-4 -96C16 -92 32 -80 34 -62M-26 -46C-16 -52 -4 -48 2 -34'), 2.4); }); L(bun, 5);
  
  c.restore();
  // Strands the blast has caught
  c.restore();
  // The flower beside her, laid on the edge
  c.save(); c.strokeStyle = INK; c.lineWidth = 11; c.lineCap = 'round'; const stem = P(`M2440 ${EDGE + 34}C2470 ${EDGE + 26} 2510 ${EDGE + 36} 2546 ${EDGE + 24}`); c.stroke(stem); c.strokeStyle = '#5fae8b'; c.lineWidth = 5; c.stroke(stem); daisy(c, 2432, EDGE + 22, 50, rng(9), { squash: .62, rows: [[13, 1, .36, 0], [11, .8, .32, .5]], n: 60, heart: .28, line: 3 }); c.restore();
  // Top right: a web strung from the corner, and what flew into it
  const cx = W + 30, cy = -30, arms = [.02, .22, .42, .62, .84, 1.06, 1.28, 1.52].map(a => a + Math.PI / 2), len = [560, 600, 520, 560, 500, 520, 480, 560]; c.strokeStyle = 'rgba(238,228,255,.75)'; c.lineWidth = 2; const pt = (i, d) => [cx + Math.cos(arms[i]) * d * len[i] / 560, cy + Math.sin(arms[i]) * d * len[i] / 560];
  c.beginPath(); arms.forEach((a, i) => { c.moveTo(cx, cy); c.lineTo(...pt(i, 600)); }); c.stroke(); c.lineWidth = 1.5; for (let d = 60; d < 560; d += 34 + d * .035) { c.beginPath(); for (let i = 0; i < arms.length - 1; i++) { const [ax, ay] = pt(i, d + r() * 8), [bx, by] = pt(i + 1, d + r() * 8), mx = (ax + bx) / 2, my = (ay + by) / 2; c.moveTo(ax, ay); c.quadraticCurveTo(mx + (cx - mx) * .09, my + (cy - my) * .09, bx, by); } c.stroke(); }
  butterfly(c, 2345, 178, 1.05, -.5, { a: '#8d62e0', fold: .72 }); butterfly(c, 1105, 250, .72, .5, { fold: .6 }); butterfly(c, 2030, 960, .5, -.3, { fold: .5, a: '#c27be8' });
})();
