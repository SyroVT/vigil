/* Violet daisies, a phone box in the rain and a night pool under fireworks. The scenes and the inked flower, petal,
   butterfly and cup are pictures in assets/art. The rest is drawn here. */
(() => {
  const K = '#0b0716', W = '#fbf8ff', S = '#b7a4e6', V = '#8d62e0', L = '#d9c6ff', uid = () => 'z' + Math.random().toString(36).slice(2, 8);
  const seed = s => () => (s = (s * 16807) % 2147483647) / 2147483647, f1 = n => n.toFixed(1);
  const pic = n => `../assets/art/daisy/${n}`, stamp = (n, x, y, w, t = '') => `<image href="${pic(n)}" x="${x - w / 2}" y="${y - w / 2}" width="${w}" height="${w}" ${t}/>`;
  // One daisy, 100 across, kept in <defs> and stamped wherever it is needed.
  const petalD = 'M-3 -8C-7 -20 -11 -28 -9 -42Q-7 -49 -3.500 -48.500L0 -46.500L3.500 -49Q8 -48 9 -41C11 -28 6 -18 3 -8Z', shadeD = 'M1 -10C2 -24 4 -34 4.500 -48Q8 -48 9 -41C11 -28 6 -18 3 -8Z';

  const ringOf = (n, off, k, burnt) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${f1((i * 5 % n + off) / n * 360)}) scale(${k})"><path d="${petalD}" fill="${burnt || W}" stroke="${K}" stroke-width="2.400" stroke-linejoin="round"/><path d="${shadeD}" fill="${S}"/><path d="M-1 -13L-3 -28M1 -14L1 -24" stroke="${K}" stroke-width=".9" stroke-linecap="round"/></g>`).join('');
  const bloom = id => `<g id="${id}">${ringOf(13, 0, 1)}${ringOf(11, .5, .84)}<circle r="13" fill="${K}"/><circle r="11" fill="#f07a2b"/><circle cx="-1" cy="-1.300" r="8.600" fill="#ffb03b"/><circle cx="-2.500" cy="-3" r="4.400" fill="#ffe28a"/><path d="M-6 3h.1M-2 6h.1M3 5h.1M6 1h.1M5 -4h.1M0 1h.1M-6 -3h.1M0 -7h.1" stroke="#9a3f16" stroke-width="2" stroke-linecap="round"/></g>`;
  const put = (id, x, y, size, turn = 0, squash = 1) => `<use href="#${id}" transform="translate(${f1(x)} ${f1(y)}) scale(${(size / 100).toFixed(3)} ${(size / 100 * squash).toFixed(3)}) rotate(${turn | 0})"/>`;
  const loose = (x, y, k, a) => `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${a | 0}) scale(${k})"><path d="${petalD}" transform="translate(0 28)" fill="${W}" stroke="${K}" stroke-width="2.600"/><path d="${shadeD}" transform="translate(0 28)" fill="${S}"/></g>`;

  const wingD = ['M3 -4C14 -34 44 -58 66 -52C78 -48 72 -26 60 -10C50 2 24 6 3 2Z', 'M3 2C22 4 46 8 50 22C54 36 44 42 40 40C40 50 34 58 30 56C18 50 6 26 3 8Z'], cellD = 'M8 -6C20 -30 42 -46 58 -44C60 -38 40 -14 8 -6ZM10 -2C30 -8 52 -20 60 -32C62 -20 48 0 10 -2ZM8 7C24 8 40 14 42 24C36 30 18 20 8 7ZM8 14C16 26 28 34 34 36C34 44 30 48 28 46C20 40 12 28 8 14Z', litD = 'M14 -10C24 -26 40 -38 50 -38C46 -28 32 -16 14 -10ZM14 10C24 12 34 17 36 22C28 24 20 18 14 10Z';
  const fly = (x, y, k, a, fold = 1, col = V) => { const w = `<path d="${wingD.join('')}" fill="${K}" stroke="${K}" stroke-width="4" stroke-linejoin="round"/><path d="${cellD}" fill="${col}"/><path d="${litD}" fill="${L}"/><path d="M64 -44h.1M66 -35h.1M46 30h.1M38 46h.1" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`; return `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"><g class="dz-w">${w}</g><g transform="scale(${-fold} 1)"><g class="dz-w">${w}</g></g><ellipse cy="2" rx="3.600" ry="17" fill="${K}"/><circle cy="-15" r="4.400" fill="${K}"/><path d="M-1 -18Q-6 -32 -15 -38M1 -18Q6 -32 15 -38" stroke="${K}" stroke-width="2" fill="none" stroke-linecap="round"/></g>`; };
  // A fuse: a twisted cord, and the spark that is eating it.
  const cord = (d, w = 5) => `<path d="${d}" fill="none" stroke="${K}" stroke-width="${w + 3.4}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#8a78bd" stroke-width="${w}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#e6dcff" stroke-width="${w * .72}" stroke-dasharray="2.200 4.200"/>`;
  const spark = (x, y, k = 1) => { let s = ''; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .2, l = i & 1 ? 9 : 14; s += `M${f1(Math.cos(a) * 5)} ${f1(Math.sin(a) * 5)}L${f1(Math.cos(a) * l)} ${f1(Math.sin(a) * l)}`; } return `<g transform="translate(${x} ${y}) scale(${k})"><circle r="17" fill="#ff8a3a" opacity=".28"/><g class="dz-s"><path d="${s}" stroke="${K}" stroke-width="4.600" stroke-linecap="round"/><path d="${s}" stroke="#ffc06a" stroke-width="2.200" stroke-linecap="round"/><path d="M0 -8L2.300 -2.600L8 -2L3.600 1.800L5 7.500L0 4.400L-5 7.500L-3.600 1.800L-8 -2L-2.300 -2.600Z" fill="#fff" stroke="#ff8a3a" stroke-width="1.600" stroke-linejoin="round"/></g></g>`; };

  const puffs = (list, cols, lx, ly, ink = 2.4) => list.map(([x, y, q]) => { const d = Math.hypot(lx - x, ly - y) || 1; return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(q + ink)}" fill="${K}"/>` + cols.map((c, k) => `<circle cx="${f1(x + (lx - x) / d * k * q * .17)}" cy="${f1(y + (ly - y) / d * k * q * .17)}" r="${f1(q * (1 - k * .19))}" fill="${c}"/>`).join(''); }).join('');

  // ---- The card's edges, and the edge of the top bar and Start: a hedge of daisies with a lit fuse through it.
  const pair = (w, ht, k, gap) => { const x = w * .19; return fly(f1(x), f1(ht * .24), k, -24, .62) + fly(f1(x - gap), f1(ht * .24 + gap * 1.05), k * .84, -38, .7); };
  // The simple one: the card's own outline, and two butterflies leaving it.
  const wings = (w, ht, { flip }) => art(w, ht, flip ? '' : pair(w, ht, .40, 40));
  function edge(w, ht, { flip, band }) {
    const id = uid(), r = seed(flip ? 7001 : band ? 4409 : 1217), y = v => flip ? ht - v : v, n = Math.round(w / 9); let g = '', p = `M-6 ${y(ht * .60)}`;
    for (let i = 0; i <= n; i++) p += `L${f1(i / n * w + (r() - .5) * 5)} ${f1(y(ht * (.52 - Math.sin(i / n * Math.PI) * .30) - r() * ht * .11))}`; p += `L${w + 6} ${y(ht * .60)}`;
    for (let i = n; i >= 0; i--) p += `L${f1(i / n * w + (r() - .5) * 3)} ${f1(y(ht * .72 + (r() > .84 ? ht * (.08 + r() * .14) : r() * ht * .06)))}`; g += `<path d="${p}Z" fill="${K}"/>`;
    // Leaves behind the flowers
    for (let i = 0; i < w / 15; i++) { const x = r() * w, v = ht * (.52 - Math.sin(x / w * Math.PI) * .24) + (r() - .4) * ht * .34, a = r() * 360; g += `<g transform="translate(${f1(x)} ${f1(y(v))}) rotate(${a | 0}) scale(${(.7 + r() * .6).toFixed(2)})"><path d="M0 0C5 -6 6 -16 0 -24C-6 -16 -5 -6 0 0Z" fill="${r() > .5 ? '#3a2370' : '#4c2f92'}" stroke="${K}" stroke-width="1.800"/><path d="M0 -2V-19" stroke="#8d62e0" stroke-width="1"/></g>`; }
    const wave = Array.from({ length: 25 }, (_, i) => { const t = i / 24, x = t * w * (band ? .90 : .93) + w * .02; return `${i ? 'L' : 'M'}${f1(x)} ${f1(y(ht * (.60 - Math.sin(t * Math.PI) * .20) + Math.sin(t * w / 26) * ht * .09))}`; }).join(''), end = wave.split('L').pop().split(' '); g += cord(wave, band ? 5 : 4.2);
    const big = band ? 54 : 50, spots = [[w * .5, ht * .38, big * 1.15]]; for (let t = 0; t < 600 && spots.length < w / 30; t++) { const x = 14 + r() * (w - 44), s = 17 + r() * r() * 26, v = ht * (.50 - Math.sin(x / w * Math.PI) * .22) + (r() - .35) * ht * .24; if (!spots.some(([a, b, c]) => Math.hypot(a - x, b - v) < (c + s) * .47)) spots.push([x, v, s]); }
    for (const [x, v, s] of spots.sort((a, b) => a[2] - b[2])) g += put(id, x, y(v), s, r() * 360, .82 + r() * .18);
    g += spark(+end[0], +end[1], .8); if (!flip) g += fly(f1(w * (band ? .235 : .19)), f1(ht * .24), band ? .30 : .27, -24, .62);
    return art(w, ht, `<defs>${bloom(id)}</defs>${g}`);
  }

  const scene = n => () => h('i', { style: `background:url(${pic(n)}) center/cover` });

  // ---- Behind the name: smoke that is still opening, with what flies out of it.
  function plate() {
    const id = uid(), r = seed(90), a = [], b = []; for (let i = 0; i < 17; i++) a.push([112 + r() * 190, i & 1 ? r() * 26 : 72 + r() * 26, 14 + r() * 15]); for (let i = 0; i < 12; i++) b.push([165 + r() * 140, 14 + r() * 68, 16 + r() * 14]);
    return art(300, 96, `<defs>${bloom(id)}</defs><path d="M84 0L66 14L88 30L60 50L86 66L70 82L92 96H300V0Z" fill="${K}"/>${puffs(a, ['#2b1757', '#4c2a92', '#6a42bd'], 252, 48)}${puffs(b, ['#4c2a92', '#7d48cf', '#b476ea'], 252, 48)}${put(id, 252, 50, 92, 10)}${put(id, 184, 80, 30, 40)}${put(id, 200, 16, 22, 0)}${loose(150, 44, .28, 60)}${loose(122, 74, .22, -30)}${fly(158, 20, .20, -30, .6)}`);
  }
  // ---- Around the picture: it becomes the middle of the flower.
  const round = inner => art(130, 130, `${inner}<circle cx="65" cy="65" r="40.500" fill="none" stroke="${K}" stroke-width="4"/><circle cx="65" cy="65" r="41" fill="none" stroke="#ffb03b" stroke-width="2"/>`);

  const flower = () => { const p = (n, off, k, y) => Array.from({ length: n }, (_, i) => `<g transform="translate(65 65) rotate(${f1((i * 5 % n + off) / n * 360)}) translate(0 ${y}) scale(${k})"><path d="M-6 0C-9 -8 -10 -14 -8 -20Q-6 -25 -3 -24L0 -22.500L3 -24.500Q7 -24 8 -19C10 -13 8 -7 6 0Z" fill="${W}" stroke="${K}" stroke-width="2.200" stroke-linejoin="round"/><path d="M1 0C2 -9 3 -16 3 -24Q7 -24 8 -19C10 -13 8 -7 6 0Z" fill="${S}"/><path d="M-2 -3L-3 -12M1 -3V-9" stroke="${K}" stroke-width=".9" stroke-linecap="round"/></g>`).join(''); return art(130, 130, `<g class="dz-turn">${p(17, 0, .88, -38)}${p(17, .5, .76, -37)}</g><circle cx="65" cy="65" r="40.500" fill="none" stroke="${K}" stroke-width="4"/><circle cx="65" cy="65" r="41" fill="none" stroke="#ffb03b" stroke-width="2"/>${fly(107, 26, .24, 28, .66)}`); };
  const steam = '<g class="dz-steam" fill="none" stroke-linecap="round">' + ['M88 84C82 76 94 70 88 61', 'M97 82C91 73 104 66 97 55', 'M106 84C100 76 112 70 106 62'].map(d => `<path d="${d}" stroke="${K}" stroke-width="5.500"/><path d="${d}" stroke="${L}" stroke-width="2.800"/>`).join('') + '</g>';
  const coffee = () => { const e = round(''); e.insertAdjacentHTML('beforeend', `<g transform="translate(-66 0)">${steam}${stamp('cup.webp', 97, 102, 54)}</g>`); return e; };
  const counter = () => art(300, 172, `<image href="${pic('coffee.jpg')}" width="300" height="172" preserveAspectRatio="xMidYMid slice"/><g transform="translate(99 -23) scale(1.3)">${steam}</g>`);

  // ---- The dock is a dark ribbon, stitched, with daisies tied to one end.
  const band = (w, ht) => art(w, ht, `<rect x="0" y="0" width="${w}" height="${ht}" rx="9" fill="#120b24"/><path d="M9 0H${w * .42}L${w * .30} ${ht}H9Q0 ${ht} 0 ${ht - 9}V9Q0 0 9 0Z" fill="#241640"/><path d="M10 3.500H${w - 10}" stroke="#6a45c0" stroke-width="2" stroke-linecap="round"/><path d="M12 8.500H${w - 12}M12 ${ht - 8}H${w - 12}" stroke="#8a78bd" stroke-width="1.300" stroke-dasharray="6 5" opacity=".75"/>`);
  const ends = (w, ht) => { const id = uid(); return art(w, ht, `<defs>${bloom(id)}</defs><path d="M-6 26C-12 12 -4 -4 12 -8" fill="none" stroke="${K}" stroke-width="6.500" stroke-linecap="round"/><path d="M-6 26C-12 12 -4 -4 12 -8" fill="none" stroke="#5fae8b" stroke-width="3" stroke-linecap="round"/>${put(id, -8, 34, 30, 30)}${put(id, 20, -7, 26, 5)}${put(id, -3, 5, 46, 12)}`); };

  // ---- What drifts: petals coming off the flower, the odd butterfly, and sparks going up.
  const P = {}; const path = () => { if (P.petal) return; P.petal = new Path2D('M0 12C-5 5 -7 -4 -5 -11Q-3 -14 0 -12Q4 -14 5.500 -10C7 -3 4 6 0 12Z'); P.shade = new Path2D('M0 12C2 4 2 -5 2 -13Q4 -14 5.500 -10C7 -3 4 6 0 12Z'); P.wing = new Path2D(wingD.join('')); P.cell = new Path2D(cellD); P.lit = new Path2D(litD); };
  function drift(c, q, d, t, W0) {
    path(); const small = W0 < 500; q.k ??= q.a > 5.65 ? 'fly' : q.a > 4.4 ? 'spark' : 'petal';
    if (q.k === 'spark') { q.y -= 34 * q.z * d; q.x += Math.sin(t + q.a) * 18 * d; c.fillStyle = `rgba(255,${170 + 50 * q.z | 0},96,${(.5 + .5 * Math.sin(t * 2.6 + q.a * 9)) * .85})`; c.beginPath(); c.arc(q.x, q.y, .8 + q.z * 1.5, 0, 7); c.fill(); return; }
    if (q.k === 'fly') { const k = (small ? .13 : .26) + q.z * (small ? .07 : .16), flap = .25 + .75 * Math.abs(Math.sin(t * 5 + q.a * 7)); q.x += (22 + 18 * q.z) * d; q.y += Math.sin(t * 1.3 + q.a * 5) * 26 * d - 5 * d; c.save(); c.translate(q.x, q.y + Math.sin(t * 5 + q.a * 7) * 2); c.rotate(.5 + Math.sin(t + q.a) * .25); for (const m of [-1, 1]) { c.save(); c.scale(k * m * flap, k); c.fillStyle = K; c.fill(P.wing); c.fillStyle = V; c.fill(P.cell); c.fillStyle = L; c.fill(P.lit); c.restore(); } c.fillStyle = K; c.beginPath(); c.ellipse(0, 0, 4 * k, 18 * k, 0, 0, 7); c.fill(); c.restore(); return; }
    q.y += 36 * q.z * d; q.x += (12 + Math.sin(t * .9 + q.a) * 30) * d; c.save(); c.translate(q.x, q.y); c.rotate(t * .6 + q.a); const s = (small ? .55 : .9) * (.55 + q.z * .6); c.scale(s * (.35 + .65 * Math.abs(Math.cos(t * .9 + q.a))), s); c.fillStyle = W; c.fill(P.petal); c.fillStyle = S; c.fill(P.shade); c.strokeStyle = K; c.lineWidth = 1.5; c.stroke(P.petal); c.restore();
  }

  // ---- The country mouse. 
  const COAT = { dusk: ['#8f7fc4', '#6b5aa3', '#d3c8f2', 'Dusk'], field: ['#a98a72', '#7d6250', '#ecdccb', 'Field'], soot: ['#3b3150', '#261f38', '#8a7fae', 'Soot'], milk: ['#f3eefc', '#c9bde6', '#ffffff', 'Milk'] };
  function mouse(coat) {
    const [a, b, l] = COAT[coat] || COAT.dusk, id = uid();
    return `<svg viewBox="0 0 150 110" class="dz-mouse" aria-hidden="true"><defs>${bloom(id)}</defs><ellipse cx="80" cy="106" rx="42" ry="3.500" fill="#000" opacity=".35"/><g class="tail">${cord('M50 98C30 104 12 98 12 82C12 68 28 66 28 54', 4.4)}</g>
      <g class="bod" stroke="${K}" stroke-width="2.600" stroke-linejoin="round"><path d="M46 98C38 74 56 48 82 50C104 52 112 74 108 92C106 102 98 104 88 104H56C50 104 47 102 46 98Z" fill="${a}"/><path d="M80 104C70 92 74 72 92 68C104 70 110 80 108 92C106 102 98 104 88 104Z" fill="${l}" stroke="none"/><path d="M50 98C44 80 54 62 66 56C58 70 58 86 66 102L56 103C52 102 51 101 50 98Z" fill="${b}" stroke="none"/><path d="M56 104C54 96 62 90 72 92C80 94 82 100 80 105Z" fill="${a}"/><path d="M88 105C88 100 96 98 102 101C104 103 103 105 101 105Z" fill="${l}"/></g>
      <g class="flw"><path d="M103 92C110 78 114 66 116 50" stroke="${K}" stroke-width="5.500" fill="none" stroke-linecap="round"/><path d="M103 92C110 78 114 66 116 50" stroke="#5fae8b" stroke-width="2.600" fill="none" stroke-linecap="round"/>${put(id, 117, 42, 34, 10)}</g>
      <g class="bod" stroke="${K}" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"><path d="M86 78C94 76 102 80 106 86C102 92 94 92 88 88Z" fill="${a}"/></g>
      <g class="hed" stroke="${K}" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"><g class="ear2"><circle cx="93" cy="17" r="14" fill="${b}"/><circle cx="94" cy="18" r="8" fill="#e59ac0" stroke="none"/></g><path d="M50 50C46 32 62 20 80 22C96 24 110 38 118 50C120 55 115 59 108 60C94 66 56 70 50 50Z" fill="${a}"/><path d="M118 50C120 55 115 59 108 60C98 64 82 66 70 64C84 60 100 56 118 50Z" fill="${l}" stroke="none"/><path d="M118 50C120 55 115 59 108 60C94 66 56 70 50 50" fill="none"/><g class="ear"><circle cx="60" cy="22" r="17" fill="${a}"/><circle cx="61.500" cy="23.500" r="10.500" fill="#e59ac0" stroke="none"/></g><path d="M116 47C121 46 124 50 121 53C118 55 114 52 116 47Z" fill="#e5669c" stroke-width="2"/>
      <g class="open"><ellipse cx="93" cy="42" rx="5" ry="6" fill="${K}" stroke="none"/><circle cx="95" cy="39.500" r="2" fill="#fff" stroke="none"/></g><path class="shut" d="M87 42q6 5 12 0" fill="none"/><path d="M106 55L124 60M105 58L120 66" stroke-width="1.200"/><path d="M80 52h.1M85 54h.1" stroke="#e59ac0" stroke-width="4"/>
      <g class="phones"><path d="M62 34C62 4 100 4 102 34" stroke="${K}" stroke-width="8" fill="none"/><path d="M62 34C62 4 100 4 102 34" stroke="var(--accent)" stroke-width="4" fill="none"/><rect x="56" y="30" width="13" height="21" rx="6.500" fill="var(--accent)"/></g></g><g class="zz" fill="var(--accent)" font-family="Instrument" font-weight="700"><text x="122" y="26" font-size="15">z</text><text x="134" y="13" font-size="11">z</text></g></svg>`;
  }

  const look = (name, file, fx, banner) => ({ name, dark: 1, art: file, fx, tint: '#1c1138', accent: '#b794ff', smoke: 'rgba(141,98,224,.20)', ink: 'light', font: 'Bebas', band: 'daisies',
      mark: { off: `<g stroke="${K}" stroke-width="1.600" stroke-linejoin="round"><path d="M20 25V17" stroke="#5fae8b" stroke-width="2.600" stroke-linecap="round"/><path d="M14 18C12 11 15 5 20 2C25 5 28 11 26 18C23 20 17 20 14 18Z" fill="#6a5a9e"/><path d="M20 3C17 8 17 14 20 19C23 14 23 8 20 3Z" fill="#9183c4"/><path d="M13 18C15 15 18 16 20 19C22 16 25 15 27 18C25 22 15 22 13 18Z" fill="#5fae8b"/></g>`,
        on: (() => Array.from({ length: 11 }, (_, i) => `<path d="M-2.200 -3.500C-4 -8 -3.600 -13 0 -13C3.600 -13 4 -8 2.200 -3.500Z" transform="translate(20 13) rotate(${f1(i * 4 % 11 / 11 * 360)})" fill="${W}" stroke="${K}" stroke-width="1.100"/>`).join('') + `<circle cx="20" cy="13" r="4.600" fill="#ffb03b" stroke="${K}" stroke-width="1.200"/><circle cx="19" cy="12" r="1.700" fill="#ffe28a"/>`)() },
      wear: { me: { bannerArt: banner, c1: '#1a1038', c2: '#4b2a94', plate: 'none', deco: 'daisyflower', font: 'bebas', fill: 'fade', n1: '#ffffff', n2: '#c9a8ff', effect: 'daisydrift', frame: 'butterflies' }, pet: { kind: 'mouse', coat: 'dusk', name: 'Country Mouse' }, trim: 'ribbon' } });
  theme({
    id: 'daisy', name: 'Violet daisies', about: 'White daisies, violet rain and fireworks over a night pool. Dresses your card, the dock and the pet as well.',
    looks: { phonebox: look('Phone box', 'phonebox.jpg', 'rain', 'phonebox'), nightpool: look('Night pool', 'nightpool.jpg', 'daisydrift', 'nightpool') },
    banner: { phonebox: { name: 'Phone box', draw: scene('phonebox.jpg') }, nightpool: { name: 'Night pool', draw: scene('nightpool.jpg') }, fireworks: { name: 'Fireworks', draw: scene('fireworks.jpg') }, moonwings: { name: 'Butterflies', draw: scene('butterflies.jpg') }, rainstreet: { name: 'Rainy street', draw: scene('rainstreet.jpg') }, coffeebar: { name: 'Coffee', draw: counter } },
    deco: { daisyflower: { name: 'Daisy', draw: flower }, daisycup: { name: 'Coffee', draw: coffee } },
    plate: { daisysmoke: { name: 'Daisy blast', draw: plate } },
    frame: { daisies: { name: 'Daisies', draw: edge }, butterflies: { name: 'Butterflies', draw: wings } },
    effect: { daisydrift: { name: 'Daisy petals', icon: 'flower-2', n: 20, wide: 44, draw: drift } },
    trim: { ribbon: { name: 'Ribbon', draw: band, front: ends } },
    pet: { mouse: { name: 'Country mouse', about: 'The country mouse, who likes a quiet life and carries a daisy. Nods to music, sits up when someone calls, and sleeps late at night.', coats: COAT, svg: mouse, w: 88, h: 62, fidget: ['wink', 'sniff', 'twitch'] } },
    css: `.dz-steam path{animation:dz-rise 2.6s steps(16) infinite alternate}.still .dz-steam path{animation:none}@keyframes dz-rise{from{transform:translateY(3px);opacity:.95}to{transform:translateY(-5px);opacity:.35}}
.dz-mouse{display:block;width:100%;overflow:visible}.dz-mouse .phones,.dz-mouse .zz,.dz-mouse .shut{display:none}.dz-mouse .hed{transform-origin:78px 62px;transition:transform .35s cubic-bezier(.3,1.3,.5,1)}.dz-mouse .open{transform-origin:93px 42px;transition:transform .08s}.dz-mouse .ear{transform-origin:64px 36px;transition:transform .15s}.dz-mouse .ear2{transform-origin:92px 28px}.dz-mouse .flw{transform-origin:103px 92px;transition:transform .4s}
.dz-mouse.wink .open{transform:scaleY(.08)}.dz-mouse.sniff .hed{transform:rotate(-7deg) translateX(4px)}.dz-mouse.sniff .flw{transform:rotate(-8deg)}.dz-mouse.twitch .ear{animation:dz-tw .18s 5 alternate}
.sleep .dz-mouse .open{display:none}.sleep .dz-mouse .shut,.sleep .dz-mouse .zz{display:block}.sleep .dz-mouse .hed{transform:translate(-2px,16px) rotate(10deg)}.sleep .dz-mouse .flw{transform:rotate(24deg)}
.music .dz-mouse .phones{display:block}.music .dz-mouse .hed{animation:dz-nod 1.05s steps(8) infinite}.alert .dz-mouse .hed{transform:translateY(-7px) rotate(-8deg)}.alert .dz-mouse .ear{animation:dz-tw .14s 9 alternate}.happy .dz-mouse{animation:dz-hop .3s 4}.happy .dz-mouse .flw{transform:rotate(-14deg)}.walk .dz-mouse{animation:dz-hop .3s infinite}
.alert .dz-s,.happy .dz-s,.music .dz-mouse .dz-s{animation:dz-spark .22s steps(2) infinite}
@keyframes dz-nod{50%{transform:translate(2px,4px) rotate(7deg)}}@keyframes dz-hop{50%{transform:translateY(-7px)}}@keyframes dz-tw{to{transform:rotate(-13deg)}}@keyframes dz-spark{50%{transform:rotate(20deg) scale(1.18)}}
.t-daisy .prog{height:7px;overflow:visible;border-radius:4px;background:repeating-linear-gradient(115deg,#5a4a8a 0 3px,#33265c 3px 6px)}.t-daisy .prog i{position:relative;border-radius:4px;background:repeating-linear-gradient(115deg,#fff 0 3px,var(--accent) 3px 6px)}.t-daisy .prog i::after{content:'';position:absolute;right:-7px;top:-4px;width:15px;height:15px;border-radius:50%;background:radial-gradient(circle,#fff 0 20%,#ffc06a 24% 42%,rgba(255,138,58,.45) 46%,rgba(255,138,58,0) 70%)}
.t-daisy .profile .np{padding-top:20px}
.t-daisy .tick{transform:none;border-radius:70% 70% 45% 45%/60% 60% 40% 40%}.t-daisy .tick.lit{background:linear-gradient(90deg,#fff 55%,#c9b6f5 55%)}.t-daisy .clock .t{font-weight:400;font-size:140px;line-height:.72;letter-spacing:.01em}.t-daisy .weather .t,.t-daisy .count .n{font-weight:400}.t-daisy .clk b{font-weight:400;font-size:28px}
.t-daisy #dock{box-shadow:0 0 0 2.5px var(--k),6px 7px 0 0 rgba(7,3,5,.78)}` });
})();
