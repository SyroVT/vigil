/* Sakura, a whole look printed like a woodblock: paper, indigo ink, one red seal and blossom. The wallpaper is assets/art/sakura.jpg, and the
   parts that move over it are in assets/art/sakura. With it, Kyoto and sakura banners, borders and falling leaves to wear with any look.
   A border is drawn on the card's own page: 332 wide, with the card's edge 38 down the top piece and 44 down the bottom one. */
(() => {
  const pic = (f, x, y, w, h, more = '') => `<image href="../assets/art/${f}" x="${x}" y="${y}" width="${w}" height="${h}" ${more}/>`;
  const banner = (file, name) => ({ name, draw: () => art(300, 172, pic(file, 0, 0, 300, 172, 'preserveAspectRatio="xMaxYMid slice"')) });
  let n = 0;
  // The temple roof sits on top of the card with a bell under each corner; the balcony rail holds it up, with a lantern.
  function kyoto(w, ht, { flip }) {
    const k = w / 332, id = 'lamp' + (++n);
    if (flip) return art(w, ht, `<defs><radialGradient id="${id}"><stop stop-color="#ffd88a" stop-opacity=".85"/><stop offset=".4" stop-color="#ff9a3c" stop-opacity=".34"/><stop offset="1" stop-color="#ff7a1c" stop-opacity="0"/></radialGradient></defs><g transform="scale(${k})">${pic('kyoto-rail.webp', -8, 4, 348, 76.2)}<circle class="lamp" cx="166" cy="69" r="30" fill="url(#${id})"/></g>`, 'jp rail');
    const bell = x => `<g transform="translate(${x} 58)"><g class="bell">${pic('kyoto-bell.webp', -6, 0, 12, 23.6)}</g></g>`;
    return art(w, ht, `<g transform="scale(${k})">${bell(3.8)}${bell(328.2)}${pic('kyoto-roof.webp', -16, -24, 364, 100.8)}</g>`, 'jp eaves');
  }
  function sakura(w, ht, { flip, band }) {
    if (band) { const bw = Math.min(w, ht * 4.6), x = (w - bw) / 2; return art(w, ht, pic('sakura-low.webp', x, ht * .06, bw, bw * .2231), 'jp'); }
    const k = w / 332;
    return art(w, ht, `<g transform="scale(${k})">${flip ? pic('sakura-low.webp', -16, 4, 364, 81.2) : pic('sakura-high.webp', -20, -10, 372, 95.4)}</g>`, 'jp bough');
  }
  // What falls. Each one turns over as it drops, so it is wide one moment and a sliver the next.
  const PETAL = 'M0 9C-6 5 -8.500 -2 -5 -8.500C-3.500 -10 -1.500 -9 0 -6.500C1.500 -9 3.500 -10 5 -8.500C8.500 -2 6 5 0 9Z';
  const MAPLE = 'M0 -12L2 -6L5.500 -8.500L5 -3.500L11.500 -5L8 -.500L10.500 2L4.500 3L5 6.500L1 4.500L.700 11L-.700 11L-1 4.500L-5 6.500L-4.500 3L-10.500 2L-8 -.500L-11.500 -5L-5 -3.500L-5.500 -8.500L-2 -6Z';
  const fall = (d, cols, vein, wind) => { let p; return (c, q, dt, t, W) => {
    p = p || new Path2D(d); const s = W < 500 ? .42 + q.z * .5 : .7 + q.z * 1.1, sway = Math.sin(t * 1.1 + q.a);
    q.y += (15 + 27 * q.z) * dt; q.x += (sway * 20 - wind * q.z) * dt;
    c.save(); c.translate(q.x, q.y); c.rotate(q.a + sway * .9 + t * .25); c.scale(s * (.25 + .75 * Math.abs(Math.cos(t * .9 + q.a * 2))), s); c.globalAlpha = .55 + q.z * .45;
    c.fillStyle = cols[(q.a * 100 | 0) % cols.length]; c.fill(p); c.strokeStyle = vein; c.lineWidth = .9; c.stroke(p); c.restore();
  }; };
  // A blossom from above, five petals around 0,0. Vigil counts with these: a bud's outline until it is done, open once it is.
  const bloom = (r, inner) => [0, 72, 144, 216, 288].map(a => `<path transform="rotate(${a}) scale(${r / 18}) translate(0 -9)" d="${PETAL}" ${inner}/>`).join('');
  const mark = {
    on: `<g transform="translate(20 14)" stroke="#8e2f4d" stroke-width="1.300" stroke-linejoin="round">${bloom(13.500, 'fill="#f3a3b8"')}<path d="M0 -6V0M5.700 -1.900L0 0M3.500 4.900L0 0M-3.500 4.900L0 0M-5.700 -1.900L0 0" stroke-width="1.100"/><circle r="1.900" fill="#c23b4a" stroke="none"/></g>`,
    off: `<g transform="translate(20 14)" stroke-width="1.700" stroke-linejoin="round" opacity=".42">${bloom(12, 'fill="none"')}</g>`,
  };
  const spray = (x, y, w, more = '') => pic('sakura/spray.webp', x, y, w, w * .8607, more);
  // The paper itself: long pale fibres, the way washi has them.
  const fibre = (() => { const r = seededLine(41); let d = ''; for (let i = 0; i < 46; i++) { const x = r() * 260, y = r() * 260, a = r() * 6.28, l = 8 + r() * 20; d += `M${x.toFixed(1)} ${y.toFixed(1)}q${(Math.cos(a) * l * .5 + r() * 6 - 3).toFixed(1)} ${(Math.sin(a) * l * .5 + r() * 6 - 3).toFixed(1)} ${(Math.cos(a) * l).toFixed(1)} ${(Math.sin(a) * l).toFixed(1)}`; } return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260"><path d="${d}" fill="none" stroke="#a98f6d" stroke-opacity=".2" stroke-width=".7"/></svg>`)}")`; })();
  function seededLine(q) { return () => (q = (q * 16807) % 2147483647) / 2147483647; }
  theme({
    id: 'japan', name: 'Sakura', about: 'A woodblock print. Your card, dock and counters are printed on the same paper, a small bird moves in, and now and then a tram crosses the bridge.',
    looks: { sakura: { name: 'Sakura', dark: 1, art: 'sakura.jpg', fx: 'sakura', tint: '#f8f1e7', accent: '#c23b4a', hum: '#ecaebd', smoke: 'transparent', ink: 'dark', font: 'Mincho', mark, band: 'sakura',
      wear: { me: { bannerArt: 'sakuraday', c1: '#fbf6ee', c2: '#f7e6e4', plate: 'none', deco: 'spray', frame: 'sakura', font: 'mincho', fill: 'solid', n1: '#2b3a63', effect: 'none' }, trim: 'sakura' } } },
    deco: { spray: { name: 'Sakura', draw: () => art(130, 130, spray(62, 62, 62)) } },
    trim: { sakura: { name: 'Sakura', front: (w, h) => art(w, h, spray(w - 22, -30, 66) + spray(-38, h - 32, 50, `transform="scale(-1 1) translate(26 0)"`)) } },
    font: { mincho: ['Mincho', 800, .84] },
    banner: { kyoto: banner('kyoto-banner.webp', 'Kyoto temple'), sakuraday: banner('sakura/banner.webp', 'Sakura by day'), sakura: banner('sakura-banner.webp', 'Sakura by night') },
    frame: { kyoto: { name: 'Temple roof', hang: 50, draw: kyoto }, sakura: { name: 'Sakura branch', hang: 54, draw: sakura } },
    effect: {
      maple: { name: 'Maple leaves', icon: 'leaf', n: 11, wide: 34, draw: fall(MAPLE, ['#c8321f', '#e0642a', '#d99a35', '#9e1f22'], 'rgba(40,14,12,.75)', 12) },
      sakura: { name: 'Sakura petals', icon: 'flower', n: 15, wide: 46, draw: fall(PETAL, ['#f7c6d0', '#f3a9ba', '#fbe6e4', '#e98aa2'], 'rgba(92,34,54,.55)', 20) },
    },
    css: `@font-face { font-family: Mincho; src: url(../assets/fonts/mincho.woff2); }
/* Paper with an indigo keyline, and the pink block printed a little out of line behind it. */
.l-sakura { --k: #2b3a63; --ink: #26304c; --ink2: rgba(38,48,76,.78); --line: rgba(43,58,99,.2); --fill: rgba(43,58,99,.065); --fill2: rgba(43,58,99,.14); --cel: ${fibre}; --drop: 0 0 0 1.5px var(--k), 5px 6px 0 0 rgba(233,150,172,.62); }
.l-sakura .w, .l-sakura #dock, .l-sakura .b, .l-sakura .rows { border-radius: 3px !important; } .l-sakura .profile { box-shadow: var(--drop) !important; } .l-sakura .profile.own { background: ${fibre}, linear-gradient(var(--c1), var(--c2)) !important; } .l-sakura .profile .ban { border-radius: 2px 2px 0 0; }
.l-sakura #dock { box-shadow: var(--drop); } .l-sakura .cnt { border-radius: 3px; } .l-sakura .tick { transform: none; border-radius: 1px; } .l-sakura .profile .face { background: #fbf6ee; box-shadow: 0 0 0 1.5px var(--k), 0 0 0 4px #fbf6ee, 0 0 0 5.500px var(--k); } .l-sakura .profile .dot { border-color: #fbf6ee; }
.l-sakura .clock { color: var(--k); } .l-sakura .clock .t { font-size: 112px; font-weight: 800; line-height: .86; letter-spacing: -.03em; text-shadow: 3px 4px 0 rgba(233,150,172,.75); } .l-sakura .show, .l-sakura h1, .l-sakura .time, .l-sakura .clk b, .l-sakura .weather .t { font-weight: 800; } .l-sakura .clk b { font-size: 21px; } .l-sakura .weather .t { font-size: 56px; }
.profile:has(> .z.jp) { padding-bottom: 46px !important; }
.bell { transform-origin: 0 1px; } .bell.go { animation: ring 3.4s ease-in-out; } .lamp { animation: lamp 5s steps(20) infinite; } .still .jp * { animation-play-state: paused !important; }
@keyframes ring { 0%, 100% { transform: none; } 12% { transform: rotate(15deg); } 30% { transform: rotate(-12deg); } 48% { transform: rotate(8deg); } 66% { transform: rotate(-5deg); } 84% { transform: rotate(2deg); } } @keyframes lamp { 0%, 100% { opacity: .55; } 40% { opacity: 1; } 55% { opacity: .78; } 70% { opacity: .95; } }`,
  });
  // A breath of wind now and then rings one bell, so nothing runs in between.
  if (typeof api !== 'undefined') setInterval(() => {
    if (!st || st.quiet || document.hidden || document.body.classList.contains('still')) return;
    const l = document.querySelectorAll('.bell:not(.go)'), e = l[Math.random() * l.length | 0]; if (!e) return; e.classList.add('go'); e.addEventListener('animationend', () => e.classList.remove('go'), { once: true });
  }, 4200);
})();
