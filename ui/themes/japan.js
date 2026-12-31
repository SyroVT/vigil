/* Kyoto and sakura: banners, borders and falling leaves for the card, to wear with any look. The pictures are in assets/art.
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
  function sakura(w, ht, { flip }) {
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
  theme({
    id: 'japan', name: 'Kyoto',
    banner: { kyoto: banner('kyoto-banner.webp', 'Kyoto temple'), sakura: banner('sakura-banner.webp', 'Sakura') },
    frame: { kyoto: { name: 'Temple roof', hang: 50, draw: kyoto }, sakura: { name: 'Sakura branch', hang: 54, draw: sakura } },
    effect: {
      maple: { name: 'Maple leaves', icon: 'leaf', n: 11, wide: 34, draw: fall(MAPLE, ['#c8321f', '#e0642a', '#d99a35', '#9e1f22'], 'rgba(40,14,12,.75)', 12) },
      sakura: { name: 'Sakura petals', icon: 'flower', n: 15, wide: 46, draw: fall(PETAL, ['#f7c6d0', '#f3a9ba', '#fbe6e4', '#e98aa2'], 'rgba(92,34,54,.55)', 20) },
    },
    css: `.profile:has(> .z.jp) { padding-bottom: 46px !important; }
.bell { transform-origin: 0 1px; } .bell.go { animation: ring 3.4s ease-in-out; } .lamp { animation: lamp 5s steps(20) infinite; } .still .jp * { animation-play-state: paused !important; }
@keyframes ring { 0%, 100% { transform: none; } 12% { transform: rotate(15deg); } 30% { transform: rotate(-12deg); } 48% { transform: rotate(8deg); } 66% { transform: rotate(-5deg); } 84% { transform: rotate(2deg); } } @keyframes lamp { 0%, 100% { opacity: .55; } 40% { opacity: 1; } 55% { opacity: .78; } 70% { opacity: .95; } }`,
  });
  // A breath of wind now and then rings one bell, so nothing runs in between.
  if (typeof api !== 'undefined') setInterval(() => {
    if (!st || st.quiet || document.hidden || document.body.classList.contains('still')) return;
    const l = document.querySelectorAll('.bell:not(.go)'), e = l[Math.random() * l.length | 0]; if (!e) return; e.classList.add('go'); e.addEventListener('animationend', () => e.classList.remove('go'), { once: true });
  }, 4200);
})();
