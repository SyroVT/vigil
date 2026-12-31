/* The café: matcha, espresso, cream and one crimson cup that never goes cold.
   CAFE.cup() and CAFE.steam() can be used by any theme:
     CAFE.cup({ w, kind, steam, tone })   a cappuccino (or kind: 'matcha'), w wide, with moving steam. Returns an element 1.62 x w tall, cup at the bottom.
     CAFE.steam(w, h, { tone, n })  only the steam, rising from the bottom middle.
   tone: 'cream' (default), 'violet', or [light, shade, ink]. */
const CAFE = (() => {
  const K = '#140a0b', TONES = { cream: ['#fff6e6', '#dcc3a4', '#5a3620'], violet: ['#efe6ff', '#a98be0', '#0b0716'] }, FPS = 12;
  // One ribbon: a line that sways as it climbs, swelling and thinning, with a slit through it, and loose curls at the top.
  function ribbon(c, W, H, t, r, [light, shade, ink]) {
    const N = 54, P = []; for (let i = 0; i <= N; i++) {
      const s = i / N, a = 6.283 * (s * r.k - t * r.v) + r.p, y = H * (.995 - s * r.len), x = W * (r.x + r.lean * s) + Math.sin(a) * W * r.sway * (.12 + .88 * Math.pow(s, .8)) + Math.sin(a * .53 + 1) * W * .03 * s;
      const swell = .74 + .42 * Math.sin(6.283 * (s * r.q - t * r.v * 1.3) + r.p * 1.7) - Math.pow(s, 3) * .62; P.push([x, y, Math.max(0, W * r.w * Math.pow(Math.sin(Math.PI * Math.min(1, s * .9 + .02)), .7) * swell)]);
    }
    // k: how much of the width. off: how far to one side, -1 to 1.
    const shape = (from, to, k, off) => { const L = [], R = []; for (let i = from; i <= to; i++) { const [x, y, w0] = P[i], w = w0 * Math.min(1, (i - from) / 7, (to - i) / 7), [a, b] = P[Math.max(0, i - 1)], [d, e] = P[Math.min(N, i + 1)], q = Math.hypot(d - a, e - b) || 1, nx = -(e - b) / q, ny = (d - a) / q; L.push([x + nx * (w * k + w0 * off), y + ny * (w * k + w0 * off)]); R.unshift([x - nx * (w * k - w0 * off), y - ny * (w * k - w0 * off)]); }
      const A = [...L, ...R], z = A.length; c.beginPath(); c.moveTo((A[z - 1][0] + A[0][0]) / 2, (A[z - 1][1] + A[0][1]) / 2); for (let i = 0; i < z; i++) { const n = A[(i + 1) % z]; c.quadraticCurveTo(A[i][0], A[i][1], (A[i][0] + n[0]) / 2, (A[i][1] + n[1]) / 2); } c.closePath(); };
    for (let i = 0; i <= N;) { if (!P[i][2]) { i++; continue; } let b = i; while (b < N && P[b + 1][2]) b++; if (b - i > 8) {
      shape(i, b, 1, 0); c.fillStyle = light; c.strokeStyle = ink; c.lineWidth = Math.max(1.3, W * .02); c.lineJoin = 'round'; c.stroke(); c.fill(); shape(i, b, .26, -.7); c.fillStyle = shade; c.fill();
      if (b - i > 26 && r.w > .05) { const m = i + Math.round((b - i) * (.45 + .12 * Math.sin(t * .7 + r.p))); shape(m - 9, m + 9, .2, .25); c.fillStyle = ink; c.globalCompositeOperation = 'destination-out'; c.fill(); c.globalCompositeOperation = 'source-over'; c.lineWidth *= .6; c.stroke(); } } i = b + 1; }
  }
  const SET = [{ x: .49, w: .105, sway: .150, k: 1.05, q: 1.1, v: .130, p: 0, len: .98, lean: .02 }, { x: .30, w: .055, sway: .085, k: 1.35, q: 1.6, v: .165, p: 2.1, len: .62, lean: -.02 }, { x: .69, w: .062, sway: .095, k: 1.25, q: 1.4, v: .150, p: 4.0, len: .74, lean: .06 }];
  function paint(e, t) { const c = e.getContext('2d'), { w, h: ht, tone, n } = e.steam, d = e.width / w; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, ht); for (const r of SET.slice(0, n).reverse()) ribbon(c, w, ht, t, r, tone); }
  function steam(w, ht, { tone = 'cream', n = 3 } = {}) { const e = document.createElement('canvas'), d = Math.min(3, Math.max(2, window.devicePixelRatio || 1)); e.className = 'steam'; e.width = Math.round(w * d); e.height = Math.round(ht * d); e.style.cssText = `width:${w}px;height:${ht}px`; e.steam = { w, h: ht, n, tone: TONES[tone] || tone }; paint(e, performance.now() / 1000); return e; }
  const KIND = { cappuccino: ['cup.webp', .82, .07, .50], matcha: ['matcha.webp', .74, .11, .53] };
  function cup({ w = 110, kind = 'cappuccino', steam: on = true, tone } = {}) { const [file, wide, left, up] = KIND[kind];
    const e = document.createElement('div'), i = document.createElement('img'); e.className = 'cup'; e.setAttribute('aria-hidden', 'true'); i.src = '../assets/art/' + file; i.alt = ''; i.draggable = false; e.style.cssText = `width:${w}px;height:${w * 1.62}px`; e.append(i);
    if (on) { const s = steam(w * wide, w * 1.08, { tone }); s.style.left = w * left + 'px'; s.style.bottom = w * up + 'px'; e.append(s); } return e;
  }
  // Drawn on twos, like animation, and only while somebody can see it.
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  setInterval(() => { if (document.hidden || calm.matches || document.body.classList.contains('still') || (typeof st !== 'undefined' && st && st.quiet)) return; for (const e of document.getElementsByClassName('steam')) paint(e, performance.now() / 1000); }, 1000 / FPS);
  return { K, cup, steam };
})();
(() => {
  const { K } = CAFE, W = '#fff4e2', M = '#a9cc52', MD = '#6f9a34', MX = '#38561f', R = '#d3121f', RD = '#7c0f1d', PL = '#2a0a1e', uid = () => 'c' + Math.random().toString(36).slice(2, 8), f1 = n => n.toFixed(1);
  const seed = s => () => (s = (s * 16807) % 2147483647) / 2147483647, INK = `stroke="${K}" stroke-linejoin="round" stroke-linecap="round"`;
  // A coffee bean 40 long, a tea leaf 44 long and a coffee cherry.
  const beanD = 'M-20 1C-20 -9 -10 -14 1 -14C13 -14 20 -8 20 0C20 9 11 14 -1 14C-12 14 -20 9 -20 1Z', bean = (x, y, k, a) => `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${a | 0}) scale(${k})"><path d="${beanD}" fill="#6d3517" ${INK} stroke-width="3.400"/><path d="M-19 4C-8 9 8 9 19 3C17 10 9 13 -1 13C-10 13 -17 10 -19 4Z" fill="#35150c"/><path d="M-13 -7C-7 -11 2 -12 8 -11C2 -8 -7 -6 -13 -7Z" fill="#c67a3f"/><path d="M-19 1C-10 -5 -5 5 3 1S14 -3 19 0" fill="none" stroke="${K}" stroke-width="3.200" stroke-linecap="round"/></g>`;
  const leafD = 'M-22 0C-14 -14 6 -16 22 0C6 14 -12 13 -22 0Z', leaf = (x, y, k, a) => `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${a | 0}) scale(${k})"><path d="${leafD}" fill="${M}" ${INK} stroke-width="3.200"/><path d="M-21 1C-8 2 8 1 21 0C6 13 -12 12 -21 1Z" fill="${MX}"/><path d="M-14 -4C-7 -10 2 -11 8 -9C1 -6 -7 -4 -14 -4Z" fill="#e0f08e"/><path d="M-30 1L18 0M-8 0L-3 -7M2 0L8 -6M-6 1L0 8M4 1L10 5" fill="none" stroke="${K}" stroke-width="1.800" stroke-linecap="round"/></g>`;
  // A tea sprig over two beans, or a heap of beans with one leaf.
  const sprig = (x, y, k, tea) => `<g transform="translate(${x} ${y}) scale(${k})">${tea ? leaf(-26, -6, .95, 200) + leaf(27, -8, .95, -20) + leaf(0, -19, .86, -86) + leaf(-13, 6, .62, 165) + leaf(15, 6, .62, 14) + bean(-5, 6, .42, 30) + bean(9, 9, .38, -30) : leaf(-27, -4, .72, 196) + leaf(28, -5, .72, -14) + bean(-14, 1, .54, 28) + bean(14, 0, .54, -34) + bean(0, 9, .56, 8) + bean(0, -8, .52, -70)}</g>`;
  // ---- Edges. Above: the shop's awning. Below: its counter.
  function awning(w, ht, big, tea) {
    const [C, CD, CX] = tea ? [M, MD, MX] : ['#f0442f', '#c21420', '#6a0c1a'];
    const top = ht * (big ? .16 : .20), lip = ht * .56, drop = ht * .19, n = Math.round(w / (big ? 30 : 24)) | 1, s = (w - 10) / n, sl = 9; let g = '', shade = '';
    for (let i = 0; i < n; i++) { const a = 5 + i * s, b = a + s, u = 5 + sl + i * (w - 10 - sl * 2) / n, v = 5 + sl + (i + 1) * (w - 10 - sl * 2) / n, light = i & 1; g += `<path d="M${f1(u)} ${top}H${f1(v)}L${f1(b)} ${lip}Q${f1(b)} ${lip + drop} ${f1((a + b) / 2)} ${lip + drop}Q${f1(a)} ${lip + drop} ${f1(a)} ${lip}Z" fill="${light ? W : CD}" ${INK} stroke-width="2.200"/><path d="M${f1(a + 1.100)} ${lip}H${f1(b - 1.100)}Q${f1(b - 1.100)} ${lip + drop - 1.400} ${f1((a + b) / 2)} ${lip + drop - 1.400}Q${f1(a + 1.100)} ${lip + drop - 1.400} ${f1(a + 1.100)} ${lip}Z" fill="${light ? '#d9b89a' : CX}"/>`;
      if (!light) g += `<path d="M${f1(u + 2)} ${top + 2}H${f1(u + (v - u) * .42)}L${f1(a + s * .34)} ${lip - 1}H${f1(a + 1.600)}Z" fill="${C}"/>`; else shade += `<path d="M${f1(u + (v - u) * .72)} ${top + 1}H${f1(v - 1)}L${f1(b - 1.200)} ${lip}H${f1(a + s * .74)}Z" fill="#ecd3b8"/>`; }
    const beam = `<rect x="${sl}" y="${top - 9}" width="${w - sl * 2}" height="10" rx="2.500" fill="#5b2c1a" ${INK} stroke-width="2.400"/><path d="M${sl + 4} ${top - 6}H${w * .62}" stroke="#b8683a" stroke-width="2.200" stroke-linecap="round"/><path d="M${w * .66} ${top - 6}H${w * .72}" stroke="#b8683a" stroke-width="2.200" stroke-linecap="round"/>`;
    return `<path d="M5 ${lip}H${w - 5}V${lip + drop + 5}H5Z" fill="${K}" opacity=".5"/>${g}${shade}<path d="M6 ${lip}H${w - 6}" stroke="${K}" stroke-width="2.200"/>${beam}`;
  }
  function counter(w, ht, tea) {
    const r = seed(811), y = ht * .24, b = ht * .52; let g = '', o = '';
    for (let i = 0; i < 14; i++) { const x = 14 + r() * (w - 80), v = y + 5 + r() * (b - y - 11), l = 16 + r() * 46; g += `<path d="M${f1(x)} ${f1(v)}q${f1(l / 2)} ${f1(r() * 3 - 1.500)} ${f1(l)} 0" stroke="${r() > .5 ? '#7a3d20' : '#d88a50'}" stroke-width="${(1 + r()).toFixed(1)}" fill="none" stroke-linecap="round"/>`; }
    const beans = [[34, 1, .40, 20], [50, 5, .36, -40], [66, 2, .34, 70], [w - 92, 4, .36, 100], [w - 74, 1, .42, -20], [w - 54, 5, .38, 35], [w * .5 - 62, 5, .30, 10], [w * .5 + 64, 4, .32, 140]]; for (const [x, d, k, a] of beans) o += bean(x, y + d - 3, k, a);
    return `<path d="M8 ${b - 2}H${w - 8}L${w - 20} ${b + ht * .2}H20Z" fill="#3a1a12" ${INK} stroke-width="2.600"/><path d="M${w * .55} ${b}H${w - 11}L${w - 22} ${b + ht * .18}H${w * .50}Z" fill="#22100d"/><rect x="2" y="${y}" width="${w - 4}" height="${b - y}" rx="4" fill="#a85a30" ${INK} stroke-width="2.800"/><path d="M5 ${b - 6}H${w - 5}V${b - 3.500}Q${w - 5} ${b - 1.500} ${w - 7} ${b - 1.500}H7Q5 ${b - 1.500} 5 ${b - 4}Z" fill="#5b2c1a"/><path d="M8 ${y + 3.500}H${w * .58}M${w * .61} ${y + 3.500}H${w * .67}" stroke="#ffb074" stroke-width="2.400" stroke-linecap="round"/>${g}${o}${sprig(w * .5, y - 2, .74, tea)}`;
  }
  const green = look => look && look.id !== 'kissaten';
  const edge = (w, ht, { flip, band, look }) => art(w, ht, flip ? counter(w, ht, green(look)) : `${awning(w, ht, band, green(look))}${sprig(w * .5, ht * (band ? .42 : .22), band ? .92 : .78, green(look))}${bean(w * .5 - 52, ht * (band ? .35 : .15), .34, 25)}${bean(w * .5 + 54, ht * (band ? .34 : .14), .34, -30)}`);

  // ---- Banners. The cup stands in the bottom right corner, clear of the fade.
  const scene = (style, kind, w) => { const e = h('div', { class: 'cafeban' }, h('i', { style })); e.append(CAFE.cup({ w, kind })); return e; };
  const wall = look => `background-image:url(../assets/art/${green(look) ? 'matchacafe' : 'kissaten'}.jpg);`;
  const cappuccino = look => scene(wall(look) + (green(look) ? 'background-size:270%;background-position:0 35%' : 'background-size:255%;background-position:0 52%'), 'cappuccino', 110);
  const matcha = look => scene(wall(look) + (green(look) ? 'background-size:270%;background-position:0 35%' : 'background-size:255%;background-position:0 52%'), 'matcha', 112);
  const barista = look => h('i', { style: wall(look) + (green(look) ? 'background-size:190%;background-position:88% 30%' : 'background-size:210%;background-position:72% 16%') });

  // ---- Around the picture: it becomes the coffee in a cup seen from above.
  const saucer = look => { const tea = green(look), [A, B, L] = tea ? ['#8d5330', '#45231a', '#d59a5c'] : [R, RD, '#ff7a4d']; return art(130, 130, `<path fill-rule="evenodd" d="M65 3A62 62 0 1 1 65 127A62 62 0 1 1 65 3ZM65 27A38 38 0 1 0 65 103A38 38 0 1 0 65 27Z" fill="${A}" ${INK} stroke-width="3"/><path d="M121 65A56 56 0 0 1 30 109L38 99A44 44 0 0 0 108 74Z" fill="${B}"/><path d="M12 47A56 56 0 0 1 48 11" fill="none" stroke="${L}" stroke-width="4" stroke-linecap="round"/><path d="M8.500 60h.1" stroke="${L}" stroke-width="4" stroke-linecap="round"/>
    ${tea ? leaf(104, 104, .5, -40) + leaf(113, 93, .4, -75) : `<g transform="rotate(-38 65 65)"><path d="M107 56H121Q129 56 129 65T121 74H107Z" fill="#f5392c" ${INK} stroke-width="3"/><path d="M109 67H123Q121 70 118 70H109Z" fill="${PL}"/><path d="M110 61.500H118" stroke="#ffc09a" stroke-width="2.200" stroke-linecap="round"/></g>`}
    <circle cx="65" cy="65" r="44.500" fill="none" stroke="${K}" stroke-width="13"/><circle cx="65" cy="65" r="45.500" fill="none" stroke="${W}" stroke-width="7.500"/><path d="M106.500 84A45.500 45.500 0 0 1 60 110.200" fill="none" stroke="#d0a68c" stroke-width="7.500"/><path d="M24 46A45.500 45.500 0 0 1 40 27" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    ${bean(27, 107, .34, 38)}${bean(15, 92, .30, -30)}`); };

  // ---- Behind the name: poured milk, folding into a rosetta.
  function pour() {
    let g = ''; const L = [[0, 46], [14, 41], [28, 35], [41, 28], [53, 20], [63, 12]]; for (const [d, k] of L) for (const m of [-1, 1]) g += `<path d="M${252 - d * 1.150} 48C${252 - d * 1.150 + 14} ${48 + m * k * .25} ${252 - d * 1.150 + 26} ${48 + m * k * .8} ${252 - d * 1.150 + 8 + k * .5} ${48 + m * k}C${252 - d * 1.150 - 6} ${48 + m * k * .92} ${252 - d * 1.150 - 9} ${48 + m * k * .42} ${252 - d * 1.150} 48Z" fill="${W}" ${INK} stroke-width="1.800"/><path d="M${252 - d * 1.150 + 1} ${48 + m * 2}C${252 - d * 1.150 + 6} ${48 + m * k * .3} ${252 - d * 1.150 + 14} ${48 + m * k * .7} ${252 - d * 1.150 + 9 + k * .3} ${48 + m * k * .9}C${252 - d * 1.150} ${48 + m * k * .7} ${252 - d * 1.150 - 3} ${48 + m * k * .4} ${252 - d * 1.150 + 1} ${48 + m * 2}Z" fill="#dcb48f"/>`;
    return art(300, 96, `<path d="M92 0C70 12 96 22 78 38S96 60 74 72S88 90 82 96H300V0Z" fill="${K}"/><path d="M104 0C84 14 110 24 92 40S110 62 90 74S102 90 98 96H300V0Z" fill="#4a2010"/><path d="M128 0C104 18 134 28 114 44S134 66 112 78S128 92 124 96H300V0Z" fill="#8a4a22"/><path d="M168 4C132 14 128 36 128 48S134 84 168 92H300V4Z" fill="#c98a4b"/><path d="M176 48H288" stroke="${K}" stroke-width="2.400"/>${g}<path d="M158 6C146 12 140 22 138 32M136 62C140 74 146 82 156 88" stroke="${W}" stroke-width="4" fill="none" stroke-linecap="round"/>`);
  }

  // ---- The dock is a plank of the counter, with the cup standing at its end.
  const plank = (w, ht) => { const r = seed(97); let g = ''; for (let i = 0; i < w / 26; i++) { const x = r() * (w - 60) + 8, y = 12 + r() * (ht - 24), l = 20 + r() * 70; g += `<path d="M${f1(x)} ${f1(y)}q${f1(l / 2)} ${f1(r() * 4 - 2)} ${f1(l)} 0" stroke="${r() > .45 ? '#1c0c0a' : '#6b3420'}" stroke-width="${(1.100 + r()).toFixed(1)}" fill="none" stroke-linecap="round"/>`; } return art(w, ht, `<rect width="${w}" height="${ht}" rx="9" fill="#341812"/><path d="M${w * .5} 0H${w - 9}Q${w} 0 ${w} 9V${ht - 9}Q${w} ${ht} ${w - 9} ${ht}H${w * .4}Z" fill="#27110e"/>${g}<path d="M10 3.500H${w * .7}M${w * .72} 3.500H${w * .76}" stroke="#c9733f" stroke-width="2.400" stroke-linecap="round"/><path d="M4 ${ht - 5}H${w - 4}" stroke="${K}" stroke-width="5"/>`); };
  const ends = (w, ht, look) => { const e = h('div', { class: 'cafeend' }); e.style.cssText = `width:${w}px;height:${ht}px`; e.append(CAFE.cup({ w: 78, kind: green(look) ? 'matcha' : 'cappuccino' }), art(w, ht, `${sprig(-2, 1, .62, green(look))}${bean(-12, 22, .32, 60)}${bean(6, 20, .30, -20)}`)); return e; };

  // ---- What drifts: beans and tea leaves, turning as they fall.
  let P; const set = () => P || (P = { bean: new Path2D(beanD), under: new Path2D('M-19 4C-8 9 8 9 19 3C17 10 9 13 -1 13C-10 13 -17 10 -19 4Z'), split: new Path2D('M-19 1C-10 -5 -5 5 3 1S14 -3 19 0'), leaf: new Path2D(leafD), dark: new Path2D('M-21 1C-8 2 8 1 21 0C6 13 -12 12 -21 1Z') });
  function drift(c, q, d, t, W0) {
    const p = set(), small = W0 < 500, b = q.a % 1 > .55, s = (small ? .17 : .34) * (.6 + q.z * .7); q.y += (b ? 44 : 26) * q.z * d; q.x += (Math.sin(t * .8 + q.a) * (b ? 8 : 30) - 6) * d; c.save(); c.translate(q.x, q.y); c.rotate(t * (b ? .9 : .5) + q.a * 3); c.scale(s, s * (b ? 1 : .35 + .65 * Math.abs(Math.cos(t * .8 + q.a)))); c.lineJoin = 'round'; c.strokeStyle = K; c.lineWidth = 3.6; const o = b ? p.bean : p.leaf; c.stroke(o); c.fillStyle = b ? '#6d3517' : M; c.fill(o); c.fillStyle = b ? '#35150c' : MX; c.fill(b ? p.under : p.dark); if (b) c.stroke(p.split); c.restore();
  }
  const cupMark = (on, tea) => `<g ${INK} stroke-width="1.700"><path d="M29 11H32.500Q36 11 36 14.500T31 18.500H28" fill="none" stroke="${K}" stroke-width="5"/><path d="M29 11H32.500Q36 11 36 14.500T31 18.500H28" fill="none" stroke="${on ? (tea ? '#5f8f2c' : R) : '#8a7468'}" stroke-width="2.200"/><path d="M8 24.500H32" stroke="${K}" stroke-width="3"/><path d="M9.500 9H30.500C30.500 17 27 23 20 23S9.500 17 9.500 9Z" fill="${on ? (tea ? '#5f8f2c' : R) : 'rgba(20,10,11,.5)'}" ${on ? '' : 'stroke="#8a7468"'}/>${on ? `<path d="M23 10H29.500C29 17 26 21.500 21 22C23.500 19 24 14 23 10Z" fill="${tea ? MX : RD}" stroke="none"/><path d="M9.500 9C9.500 6.500 14 5 20 5S30.500 6.500 30.500 9S26 12.500 20 12.500S9.500 11.500 9.500 9Z" fill="${W}"/><path d="M12.500 9C12.500 7.600 16 6.900 20 6.900S27.500 7.600 27.500 9S24 11 20 11S12.500 10.400 12.500 9Z" fill="${tea ? '#b5dc55' : '#b8703a'}" stroke="none"/><path d="M20 10.600L16.500 8.600Q17.500 7.200 20 8.300Q22.500 7.200 23.500 8.600Z" fill="${W}" stroke="none"/>` : ''}</g>`;

  const look = (name, file, tint, accent, smoke, bannerArt, c1, c2, n1) => ({ name, dark: 1, art: file + '.jpg', fx: 'cafedrift', tint, accent, smoke, ink: 'light', band: 'awning', mark: { on: cupMark(true, file !== 'kissaten'), off: cupMark(false) },
    wear: { me: { bannerArt, c1, c2, plate: 'none', deco: 'saucer', font: 'bebas', fill: 'ink', n1, n2: null, effect: 'cafedrift', frame: 'awning' }, pet: {}, trim: 'counter' } });
  theme({
    id: 'cafe', name: 'Café', about: 'Matcha, espresso and a cappuccino that keeps steaming. Dresses your card and the dock as well.',
    looks: {
      kissaten: look('Coffee bar', 'kissaten', '#2a100d', '#ffae5e', 'rgba(255,150,80,.17)', 'cappuccino', '#5a2114', '#220d0c', '#fff4e2'),
      matcha: look('Matcha bar', 'matchacafe', '#14190d', '#c4e065', 'rgba(196,224,101,.17)', 'matcha', '#2f4418', '#12160c', '#f4f8d8'),
    },
    banner: { cappuccino: { name: 'Cappuccino', draw: cappuccino }, matcha: { name: 'Matcha', draw: matcha }, barista: { name: 'Barista', draw: barista } },
    deco: { saucer: { name: 'Cup and saucer', draw: saucer } },
    plate: { pour: { name: 'Latte art', draw: pour } },
    frame: { awning: { name: 'Café awning', draw: edge } },
    effect: { cafedrift: { name: 'Beans and leaves', icon: 'coffee', n: 9, wide: 22, draw: drift } },
    trim: { counter: { name: 'Café counter', draw: plank, front: ends } },
    css: `.cup{position:relative;flex:none;pointer-events:none}.cup img{position:absolute;left:0;bottom:0;width:100%;display:block}.cup .steam{position:absolute}
.cafeban{position:relative}.cafeban>i{position:absolute;inset:0;-webkit-mask:linear-gradient(#000 45%,transparent);mask:linear-gradient(#000 45%,transparent)}.cafeban .cup{position:absolute;right:4px;bottom:6px}.profile .ban:has(.cafeban){-webkit-mask:none;mask:none}
.pv .cafeban .cup{zoom:.62}
.cafeend{position:relative}.cafeend>svg{position:absolute;left:0;top:0;overflow:visible}.cafeend .cup{position:absolute;right:-68px;bottom:-6px}
.t-cafe{--k:#140a0b}.t-cafe .profile .np{padding-top:26px}.l-matcha .clock{color:#1d0f0c}.l-matcha .clock .t{-webkit-text-stroke:11px #fff6e6;paint-order:stroke fill;text-shadow:none;filter:drop-shadow(4px 5px 0 var(--k))}.l-matcha .clock .d{-webkit-text-stroke:5px #fff6e6;paint-order:stroke fill}.l-matcha .clock .tick{background:rgba(29,15,12,.28)}.l-matcha .clock .tick.lit{background:#b3141f}.t-cafe .prog{height:6px}.t-cafe #dock{box-shadow:0 0 0 2.5px var(--k),6px 7px 0 0 rgba(20,10,11,.78)}` });
})();
