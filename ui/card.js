// Your card: everything about how it looks, and the pieces it is dressed with. All of it is drawn here.
const ME = { name: 'You', line: '', status: 'online', picture: null, px: 50, py: 50, zoom: 1, banner: null, bx: 50, by: 50, bz: 1, pictureStill: null, bannerStill: null, c1: null, c2: null, plate: 'none', deco: 'none', font: 'grenze', fill: 'solid', n1: null, n2: null, effect: 'none', frame: 'inked' };
const me = () => ({ ...ME, ...st.cfg.me });
const STATUS = { online: ['Online', '#45a366'], away: ['Away', '#e0a030'], busy: ['Do not disturb', '#d8402f'], hidden: ['Invisible', '#8a8488'] };
const NAMEFONT = { grenze: ['Grenze', 600, 1], cinzel: ['Cinzel', 600, .84], pirata: ['Pirata', 400, 1.12], metal: ['MetalMania', 400, 1.02], bebas: ['Bebas', 400, 1.12], clean: ['Instrument', 700, .84], easy: ['Lexend', 600, .8], mono: ['Mono', 700, .7] };
const FILL = { solid: 'Plain', fade: 'Two colours', glow: 'Glow', outline: 'Outline', ink: 'Ink shadow' };
const PLATE = { none: 'None', eyes: 'Eyes', crows: 'Crow moon', feathers: 'Feathers', thorns: 'Thorns', brush: 'Brush' };
const DECO = { none: 'None', ring: 'Ring', eyes: 'Eyes', feathers: 'Feathers', thorns: 'Thorns', eclipse: 'Eclipse' };
const FRAME = { inked: 'Inked eyes', simple: 'Simple eyes', feathers: 'Feathers', thorns: 'Thorns', none: 'None' };
const EFFECT = { none: 'None', crows: 'Crows', feathers: 'Feathers', embers: 'Embers', rain: 'Rain', petals: 'Petals', snow: 'Snow' };
const THEMES = { look: ['Match the look', null, null], blood: ['Smoke', '#5d5759', '#3a0309'], crimson: ['Crimson night', '#0f1030', '#d3121f'], violet: ['Nightshade', '#1a0b2e', '#7a35c9'], ember: ['Ember', '#1a0608', '#d9531e'], bone: ['Bone', '#efe7df', '#b9aca2'] };

// The round picture. It can sit anywhere in its circle and be zoomed; left edge = px * (circle - zoomed width), so the two never leave a gap.
const aim = (i, a) => { i.style.objectPosition = i.style.transformOrigin = `${a.px}% ${a.py}%`; i.style.transform = `scale(${a.zoom})`; };
function face(c, still) { const f = h('div', { class: 'face' }); if (!c.picture) { f.append(block(true)); return f; } const i = moving(still && c.pictureStill || c.picture, c.pictureStill, () => f.replaceChildren(block(true))); aim(i, c); f.append(i); return f; }
const spot = c => ({ px: c.bx, py: c.by, zoom: c.bz });
// A picture, or a GIF from the picker, which is a short silent video. One that will not load, like before the Wi-Fi is up, stays out of sight and tries again.
function moving(src, still, lost) {
  if (!/^https:.*\.(webm|mp4)([?#]|$)/i.test(src)) return h('img', { class: 'mv', src: url(src), alt: '', draggable: 'false', onerror: lost });
  const v = h('video', { class: 'mv', loop: true, playsinline: true, disablepictureinpicture: true, poster: still }); let wait = 5000; v.muted = v.autoplay = true;
  v.addEventListener('error', () => { v.style.visibility = 'hidden'; setTimeout(() => { if (v.isConnected) v.load(); }, wait); wait = Math.min(wait * 2, 300000); }); v.addEventListener('loadeddata', () => { v.style.visibility = ''; wait = 5000; }); v.src = src; return v;
}
const seeded = q => () => (q = (q * 16807) % 2147483647) / 2147483647;
const svgOf = (w, ht, inner, cls) => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); e.setAttribute('viewBox', `0 0 ${w} ${ht}`); e.setAttribute('width', w); e.setAttribute('height', ht); e.setAttribute('class', cls); e.setAttribute('aria-hidden', 'true'); e.innerHTML = inner; return e; };
function quill(x, y, rot, s, pale) {
  let b = ''; for (let k = 0; k < 9; k++) { const u = -13 + k * 3.1, q = 6.6 * Math.sin((k + 1.5) / 11 * Math.PI); if (k % 3 !== 1) b += `M0 ${u.toFixed(1)}L${q.toFixed(1)} ${(u - 4.6).toFixed(1)}`; b += `M${(-q * .35).toFixed(1)} ${(u - 1.8).toFixed(1)}L${(-q * .86).toFixed(1)} ${(u - 4.4).toFixed(1)}`; }
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(0)}) scale(${s.toFixed(2)})"><path d="M0 -23C8 -14 9 3 4 11L6.500 13L2 18L-1 18L-5 12L-3.500 10C-8 2 -7 -13 0 -23Z" fill="${pale ? '#d8d0cb' : '#0a0607'}" stroke="${pale ? '#0a0607' : '#8f8683'}" stroke-width=".55"/><path d="${b}" stroke="${pale ? '#4a4043' : '#6d6462'}" stroke-width=".45" fill="none"/><path d="M0 -21L.6 28" stroke="${pale ? '#0a0607' : '#cfc7c2'}" stroke-width=".8" fill="none"/></g>`;
}
const CROW = 'M-46 -3L-74 -11L-70 2L-76 10L-44 7C-14 15 20 11 36 4L56 3L39 -5C26 -13 -14 -12 -46 -3Z', WING = 'M20 2C24 -46 6 -79 -10 -103L-15 -86L-28 -98L-31 -75L-46 -85L-45 -61L-59 -64L-52 -42L-62 -40C-50 -20 -40 -10 -28 -2Z';
const bird = (x, y, s, rot, flip) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s})" fill="#070304"><path d="${CROW}"/><path d="${WING}"/><path d="${WING}" transform="scale(1 -.5)"/></g>`;
// A bramble: a wandering stem with hooked thorns on both sides.
function bramble(pts, r, col) { let d = `M${pts[0]}`, t = ''; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / L, ny = (bx - ax) / L, s = i & 1 ? 1 : -1, h2 = 6 + r() * 6; d += `L${bx.toFixed(1)} ${by.toFixed(1)}`; const mx = (ax + bx) / 2, my = (ay + by) / 2, ux = (bx - ax) / L, uy = (by - ay) / L; t += `M${(mx - ux * 3.4).toFixed(1)} ${(my - uy * 3.4).toFixed(1)}L${(mx + nx * s * h2 + ux * 4).toFixed(1)} ${(my + ny * s * h2 + uy * 4).toFixed(1)}L${(mx + ux * 3.4).toFixed(1)} ${(my + uy * 3.4).toFixed(1)}Z`; } return `<path d="${t}" fill="${col}" stroke="#070304" stroke-width="1.200"/><path d="${d}" fill="none" stroke="#070304" stroke-width="5.400" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"/>`; }

const defs = id => `<defs><clipPath id="${id}s"><path d="${SCLERA}"/></clipPath><pattern id="${id}d" width="2.300" height="2.300" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><circle cx="1.150" cy="1.150" r=".72" fill="#1a1415"/></pattern></defs>`;
function plateArt(kind) {
  const r = seeded(77 + kind.length * 31), id = 'p' + Math.random().toString(36).slice(2, 8); let g = '';
  if (kind === 'eyes') { let m = ''; for (let i = 0; i < 120; i++) { const x = 90 + Math.pow(r(), .6) * 210; m += `<path d="M${x.toFixed(0)} ${(r() * 96).toFixed(0)}q${(6 + r() * 9).toFixed(0)} -3 ${(12 + r() * 18).toFixed(0)} ${(r() * 6 - 3).toFixed(0)}" stroke-width="${(.4 + r()).toFixed(1)}" opacity="${(.15 + r() * .4).toFixed(2)}"/>`; } g = `<path d="M118 0L96 14L112 26L88 40L110 54L92 70L116 82L104 96H300V0Z" fill="#070304"/><g fill="none" stroke="#efe8e4">${m}</g>` + [[248, 48, 1.06, -8, 1], [196, 24, .54, 12], [190, 72, .5, -14], [288, 18, .5, 16], [286, 80, .56, -10], [228, 84, .4, 6]].map(([x, y, s, a, l]) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><g class="lid">${inkEye(id, !!l, r)}</g></g>`).join(''); }
  else if (kind === 'crows') g = `<circle cx="250" cy="48" r="40" fill="var(--accent)"/>${bird(250, 54, .52, -14)}${bird(160, 28, .24, -22)}${bird(176, 72, .19, -8)}${bird(282, 20, .2, -30, 1)}${bird(136, 58, .14, -14)}`;
  else if (kind === 'feathers') for (let i = 0; i < 17; i++) { const x = 90 + Math.pow(r(), .7) * 210; g += quill(x, 8 + r() * 80, r() * 160 - 80, .6 + r() * 1.1, r() > .62); }
  else if (kind === 'thorns') for (let k = 0; k < 4; k++) { const p = []; for (let i = 0; i <= 13; i++) p.push([80 + i * 18, 12 + k * 25 + Math.sin(i * .9 + k * 2) * 11 + r() * 5]); g += bramble(p, r, k & 1 ? '#5b4648' : 'var(--accent)'); }
  else if (kind === 'brush') { for (let i = 0; i < 46; i++) { const y = 8 + r() * 80; g += `<path d="M${(70 + r() * 90).toFixed(0)} ${y.toFixed(0)}Q${(190 + r() * 40).toFixed(0)} ${(y - 9 + r() * 14).toFixed(0)} 304 ${(y + r() * 10 - 5).toFixed(0)}" stroke="${i % 6 ? '#070304' : 'var(--accent)'}" stroke-width="${(1 + r() * 7).toFixed(1)}" stroke-linecap="round" fill="none" opacity="${(.5 + r() * .5).toFixed(2)}"/>`; } }
  return kind === 'none' ? null : svgOf(300, 96, defs(id) + g, 'plate');
}
function decoArt(kind) {
  const r = seeded(913), id = 'a' + Math.random().toString(36).slice(2, 8), P = (a, d) => [65 + Math.cos(a) * d, 65 + Math.sin(a) * d]; let g = '';
  if (kind === 'ring') g = '<circle cx="65" cy="65" r="44.500" fill="none" stroke="#070304" stroke-width="7"/><circle cx="65" cy="65" r="44.500" fill="none" stroke="var(--accent)" stroke-width="3"/>';
  else if (kind === 'eyes') { let d = ''; for (let i = 0; i <= 60; i++) { const [x, y] = P(i / 60 * 6.283, 55 + r() * 7); d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; } g = `<path d="${d}ZM65 26A39 39 0 1 0 65 104A39 39 0 1 0 65 26Z" fill="#070304" fill-rule="evenodd"/>`; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 - 1.57, [x, y] = P(a, 49); g += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(a * 57.3 + 90).toFixed(0)}) scale(${i ? .34 : .5})"><g class="lid">${inkEye(id, i === 0, r)}</g></g>`; } }
  else if (kind === 'feathers') for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283, [x, y] = P(a, 48 + (i & 1) * 4); g += quill(x, y, a * 57.3 + 90 + 38, .66 + r() * .22, i % 5 === 0); }
  else if (kind === 'thorns') { for (const o of [0, 1.1]) { const p = []; for (let i = 0; i <= 26; i++) p.push(P(i / 26 * 6.283 + o, 47 + Math.sin(i * 1.4 + o * 5) * 4)); g += bramble(p, r, o ? '#5b4648' : 'var(--accent)'); } }
  else if (kind === 'eclipse') { for (let i = 0; i < 150; i++) { const a = r() * 6.283, far = 47 + Math.pow(r(), 2.6) * 17 * (1 + .5 * Math.sin(a * 3 + 1)), [x, y] = P(a, 42), [u, v] = P(a + (r() - .5) * .16, far); g += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}L${u.toFixed(1)} ${v.toFixed(1)}" stroke-width="${(1 + r() * 2.6).toFixed(1)}" opacity="${(.45 + r() * .55).toFixed(2)}"/>`; } g = `<circle cx="65" cy="65" r="45" fill="none" stroke="var(--accent)" stroke-width="5"/><g stroke="var(--accent)" stroke-linecap="round">${g}</g><circle cx="65" cy="65" r="42.500" fill="#070304"/><path d="M29 42A43 43 0 0 1 64 22" fill="none" stroke="#fff" stroke-width="2.400" stroke-linecap="round" opacity=".85"/>`; }
  return kind === 'none' ? null : svgOf(130, 130, defs(id) + g, 'deco' + (kind === 'eclipse' ? ' under' : ''));
}
function edgeArt(kind, w, ht, flip) {
  if (kind === 'inked' || kind === 'simple') return inkBand(w, ht, flip ? 90210 : 4711, flip ? 13 : 15, flip, kind);
  const r = seeded(flip ? 555 : 222), y = v => flip ? ht - v : v; let g = '';
  if (kind === 'feathers') { for (const [n, base, s] of [[21, .50, 1.35], [24, .62, 1.05]]) for (let i = 0; i <= n; i++) { const x = i / n * w; g += quill(x, y(ht * (base - Math.sin(i / n * Math.PI) * .14)), (flip ? 180 : 0) + (i / n - .5) * 84 + (r() - .5) * 20, s * (.8 + r() * .35), r() > .9); } }
  else if (kind === 'thorns') for (let k = 0; k < 3; k++) { const p = []; for (let i = 0; i <= 24; i++) p.push([i / 24 * w, y(ht * (.44 + k * .12) + Math.sin(i * .8 + k * 2.1) * 9 + r() * 5)]); g += bramble(p, r, k === 1 ? 'var(--accent)' : '#5b4648'); }
  else return null;
  return svgOf(w, ht, g, 'ink');
}
const lum = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255); return .3 * r + .59 * g + .11 * b; };
// Dresses the card's own box: colours, banner, edges and whatever drifts across it. Pieces are kept and only redrawn when they change.
class Card {
  constructor(el) { this.el = el; this.k = {}; this.fx = h('canvas', { class: 'cfx' }); this.air = new Weather(this.fx); }
  keep(name, key, make) { const s = this.k[name]; if (s && s.key === key) return s.v; const v = make(); this.k[name] = { key, v }; return v; }
  // GIFs from the picker stop when nobody can see the card.
  roll(on = this.rolls !== false) { this.rolls = on; for (const v of this.el.querySelectorAll('video.mv')) on ? v.play().catch(() => {}) : v.pause(); }
  dress() {
    const c = me(), s = this.el.style, own = c.c1 && c.c2, a = this.keep('a', c.frame, () => { const e = edgeArt(c.frame, 332, 98, false); if (e) e.classList.add('a'); return e; }), z = this.keep('z', c.frame, () => { const e = edgeArt(c.frame, 332, 84, true); if (e) e.classList.add('z'); return e; });
    this.el.classList.toggle('plain', c.frame === 'none'); this.el.classList.toggle('own', !!own); this.el.classList.toggle('bannered', !!c.banner);
    if (own) { s.setProperty('--c1', c.c1); s.setProperty('--c2', c.c2); this.el.classList.toggle('lite', (lum(c.c1) + lum(c.c2)) / 2 > .58); const dark = (lum(c.c1) + lum(c.c2)) / 2 > .58; for (const [k, v] of Object.entries(dark ? { ink: '#1d1416', ink2: 'rgba(29,20,22,.74)', line: 'rgba(29,20,22,.18)', fill: 'rgba(29,20,22,.09)', fill2: 'rgba(29,20,22,.17)' } : { ink: '#fff', ink2: 'rgba(255,255,255,.76)', line: 'rgba(255,255,255,.14)', fill: 'rgba(12,4,6,.30)', fill2: 'rgba(255,255,255,.17)' })) s.setProperty('--' + k, v); } else this.el.classList.remove('lite'); if (!own) for (const k of ['c1', 'c2', 'ink', 'ink2', 'line', 'fill', 'fill2']) s.removeProperty('--' + k);
    if (this.kind !== c.effect) { this.kind = c.effect; this.air.set(c.effect === 'none' ? '' : c.effect, 300, 560, c.effect === 'rain' ? 34 : c.effect === 'crows' ? 6 : c.effect === 'feathers' ? 13 : 22); }
    const banner = this.keep('b', c.banner, () => c.banner ? h('div', { class: 'ban' }, moving(c.banner, c.bannerStill)) : null); if (banner) aim(banner.firstChild, spot(c)); queueMicrotask(() => this.roll());
    return { c, back: [banner, c.effect === 'none' ? null : this.fx], edges: [a, z] };
  }
  // Kept while the picture is the same, so moving or zooming it never starts a GIF over.
  face(c) { const f = this.keep('f', c.picture, () => face(c)), i = f.querySelector('.mv'); if (i) aim(i, c); return f; }
  who() {
    const c = me(), [f, wt, sz] = NAMEFONT[c.font] || NAMEFONT.grenze, n1 = c.n1 || 'var(--accent)', n2 = c.n2 || 'var(--ink)', fit = Math.min(1, 9.5 / Math.max(9.5, c.name.length));
    const look = { solid: `color:${n1}`, fade: `background:linear-gradient(90deg,${n1},${n2});-webkit-background-clip:text;color:transparent`, glow: `color:${n1};text-shadow:0 0 5px ${n1},0 0 16px ${n1}`, outline: `color:transparent;-webkit-text-stroke:1.4px ${n1}`, ink: `color:${n1};text-shadow:2px 2.5px 0 #070304` }[c.fill];
    return h('div', { class: 'who' }, this.keep('p', c.plate, () => plateArt(c.plate)), h('button', { class: 'av', title: 'Change your picture', 'aria-label': 'Change your picture', onclick: () => run('changePicture') }, this.face(c), this.keep('d', c.deco, () => decoArt(c.deco)), h('i', { class: 'dot', title: STATUS[c.status][0], style: `background:${STATUS[c.status][1]}` }), h('i', { class: 'pen' }, ic('camera', 22))), h('button', { class: 'grow', title: 'Edit your card', onclick: () => run('studio', 'card') }, h('div', { class: 'nm', style: `font-family:${f};font-weight:${wt};font-size:${(36 * sz * fit).toFixed(1)}px;${look}` }, c.name), h('div', { class: 'say cut' }, c.line)));
  }
}
