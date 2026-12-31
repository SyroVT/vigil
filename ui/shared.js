// Small helpers every screen uses. h() builds elements with textContent only, so nothing from a message can run as code.
let st = null; const subs = [];
function h(tag, p, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(p || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') typeof v === 'string' ? e.style.cssText = v : Object.entries(v).forEach(([a, b]) => e.style.setProperty(a, b));
    else if (k === 'class') e.className = v; else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(9).filter(x => x != null && x !== false && x !== '')); return e;
}
function ic(n, size) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = ICONS[n] || ''; if (size) s.style.width = s.style.height = size + 'px'; return s; }
const btn = (icon, label, f, cls = '') => h('button', { class: `b i ${cls}`, title: label, 'aria-label': label, onclick: f }, ic(icon));
async function run(name, ...args) { const r = await api.run(name, args); if (r && r.error) { toast(r.error); throw new Error(r.error); } return r && r.ok; }
let toast = m => console.warn(m);

/* The eye. Anything Vigil counts is a row of them: shut until it is done, open once it is. */
function block(lit, size) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 40 26'); s.setAttribute('class', 'blk' + (lit ? ' lit' : '')); s.innerHTML = '<g class="c" fill="none" stroke-width="2.6" stroke-linecap="round"><path d="M4 11Q20 23 36 11M11 17L8.500 22M20 19V24.500M29 17L31.500 22"/></g><g class="o"><path d="M1 14Q19 -5 39 11Q23 30 1 14Z" fill="#f4ece8"/><circle class="iris" cx="20.500" cy="12.500" r="8"/><path d="M20.500 6Q24 12.500 20.500 19Q17 12.500 20.500 6Z" fill="#090304"/><circle cx="23.500" cy="9.500" r="1.700" fill="#fff"/></g>'; if (size) { s.style.width = size + 'px'; s.style.flex = 'none'; } return s; }
// The logo: an eye cut by a V. Always one flat colour.
function logo(size) { const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), id = 'v' + Math.random().toString(36).slice(2); e.setAttribute('viewBox', '2 12 96 76'); e.setAttribute('aria-hidden', 'true'); e.style.cssText = `width:${size}px;flex:none;display:block`; e.innerHTML = `<mask id="${id}"><path d="M4 50C20 24 34 15 50 15S80 24 96 50C80 76 66 85 50 85S20 76 4 50Z" fill="#fff"/><path d="M27 6L50 70L73 6" fill="none" stroke="#000" stroke-width="10" stroke-miterlimit="8"/></mask><rect width="100" height="100" fill="currentColor" mask="url(#${id})"/>`; return e; }
const wall = (n, lit, cols, gap = 3) => h('div', { class: 'blocks', style: `grid-template-columns:repeat(${cols},1fr);gap:${gap}px` }, Array.from({ length: n }, (_, i) => cols > 12 ? h('i', { class: 'tick' + (i < lit ? ' lit' : '') }) : block(i < lit)));

/* The ink: a torn black edge with eyes in it. It frames the two things that watch for you, the top bar and your card, and nothing else. */
function inkBand(w, ht, seed, eyes, flip, style = st.cfg.eyes) {
  let q = seed; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, y = v => flip ? ht - v : v, p = [`M${-6} ${y(ht * .62)}`], n = Math.round(w / 9);
  for (let i = 0; i <= n; i++) { const x = i / n * w, arch = Math.sin(i / n * Math.PI), v = ht * (.52 - arch * .34) - r() * ht * .13; p.push(`L${(x + (r() - .5) * 5).toFixed(1)} ${y(v).toFixed(1)}`); }
  p.push(`L${w + 6} ${y(ht * .62)}`); for (let i = n; i >= 0; i--) { const x = i / n * w, drip = r() > .84 ? ht * (.10 + r() * .22) : r() * ht * .07; p.push(`L${(x + (r() - .5) * 3).toFixed(1)} ${y(ht * .74 + drip * (1 - Math.sin(i / n * Math.PI) * .4)).toFixed(1)}`); } p.push('Z');
  const simple = style === 'simple', list = [];
  for (let t = 0; t < 900 && list.length < (simple ? eyes : Math.ceil(eyes * .8)); t++) { const s = list.length ? (simple ? .30 : .36) + r() * .34 : .98, x = list.length ? 12 + r() * (w - 24) : w * (.47 + r() * .06), top = ht * (.52 - Math.sin(x / w * Math.PI) * .34), v = list.length ? top + 9 * s + 5 + r() * Math.max(1, ht * .70 - top - 20 * s) : ht * .50; if (list.some(e => Math.abs(e.x - x) < (e.s + s) * (simple ? 23 : 28) && Math.abs(e.v - v) < (e.s + s) * (simple ? 13 : 15))) continue; list.push({ x, v, s, a: (r() - .5) * 38 }); }
  const uid = 'k' + seed + Math.random().toString(36).slice(2, 7), edge = p.join('');
  const flat = '<path d="M-26 2Q-3 -20 26 -2Q5 20 -26 2Z" fill="#f4ece8"/><g class="gaze"><circle r="9.500" fill="none" stroke="#0a0405" stroke-width="2.200"/><circle r="5.200" fill="#0a0405"/><circle cx="2.600" cy="-3" r="1.600" fill="#fff"/></g><path d="M-20 -7L-25 -14M-9 -13L-11 -21M5 -14L7 -22M17 -9L23 -15" stroke="#f4ece8" stroke-width="1.800" stroke-linecap="round"/>';
  const g = list.map((e, i) => `<g transform="translate(${e.x.toFixed(1)} ${y(e.v).toFixed(1)}) rotate(${e.a.toFixed(0)}) scale(${e.s.toFixed(2)})"><g class="lid">${simple ? flat : inkEye(uid, i === 0, r)}</g></g>`).join('');
  // Dry brush marks that run with the ink, and a few loose feathers between the eyes.
  let marks = '', quills = '';
  if (!simple) {
    for (let i = 0; i < w / 2.6; i++) { const x = r() * w, v = ht * (.16 + r() * .66), l = 5 + r() * 20, t = (r() - .5) * 9, o = .16 + r() * .5; marks += `<path d="M${x.toFixed(1)} ${v.toFixed(1)}q${(l * .5).toFixed(1)} ${(t - 2).toFixed(1)} ${l.toFixed(1)} ${t.toFixed(1)}" stroke-width="${(.35 + r() * .8).toFixed(2)}" opacity="${o.toFixed(2)}"/>`; }
    for (let i = 0; i < Math.round(w / 150); i++) { const x = w * ((i + .3 + r() * .4) / Math.round(w / 150)), v = ht * (.50 + r() * .2); let b = ''; for (let k = 0; k < 13; k++) { const u = -15 + k * 2.3, q = 7.5 * Math.sin((k + 1.5) / 15 * Math.PI); b += `M0 ${u.toFixed(1)}L${q.toFixed(1)} ${(u - 5).toFixed(1)}M0 ${u.toFixed(1)}L${(-q * .8).toFixed(1)} ${(u - 4.6).toFixed(1)}`; } quills += `<g transform="translate(${x.toFixed(1)} ${v.toFixed(1)}) rotate(${(r() * 150 - 75).toFixed(0)}) scale(${(.55 + r() * .4).toFixed(2)})"><path d="M0 -21C7 -12 8 6 1 17L-1 17C-7 6 -6 -12 0 -21Z" fill="#0d090a" stroke="#cfc8c4" stroke-width=".5"/><path d="${b}M0 -20L0 26" stroke="#d9d2ce" stroke-width=".8" fill="none"/></g>`; }
  }
  const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); e.setAttribute('class', 'ink'); e.setAttribute('viewBox', `0 0 ${w} ${ht}`); e.setAttribute('width', w); e.setAttribute('height', ht); e.setAttribute('aria-hidden', 'true');
  e.innerHTML = simple ? `<path d="${edge}" fill="#070304"/>${g}` : `<defs><clipPath id="${uid}e"><path d="${edge}"/></clipPath><clipPath id="${uid}s"><path d="${SCLERA}"/></clipPath><pattern id="${uid}d" width="2.300" height="2.300" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><circle cx="1.150" cy="1.150" r=".72" fill="#1a1415"/></pattern></defs><path d="${edge}" fill="#070304"/><g clip-path="url(#${uid}e)"><g fill="none" stroke="#efe8e4" stroke-linecap="round">${marks}</g>${quills}</g>${g}`;
  return e;
}
// One etched eye: heavy lids, a hatched and halftoned white, a grey iris with a slit. The first in each band takes the accent colour.
const SCLERA = 'M-31 7C-24 -5 -10 -17 7 -16C20 -15 28 -7 32 -3C25 9 11 17 -5 15C-17 14 -25 11 -31 7Z';
function inkEye(uid, lead, r) {
  let spokes = '', hatch = '', veins = '', rays = '';
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + r() * .1, m = 5 + r() * 2.2; spokes += `M${(Math.cos(a) * m).toFixed(1)} ${(Math.sin(a) * m).toFixed(1)}L${(Math.cos(a) * 9.6).toFixed(1)} ${(Math.sin(a) * 9.6).toFixed(1)}`; }
  for (let i = 0; i < 15; i++) { const x = -26 + i * 4; hatch += `M${x} -20L${(x + 3 + r() * 2).toFixed(1)} ${(-9 + Math.abs(x) * .16 + r() * 4).toFixed(1)}`; }
  for (const [x, v, d] of [[-24, 7, 1], [-20, 10, 1], [27, 0, -1], [24, 5, -1]]) veins += `M${x} ${v}l${(d * (4 + r() * 3)).toFixed(1)} ${(-1 - r() * 2).toFixed(1)}l${d * 2} ${(1 + r()).toFixed(1)}`;
  for (let i = 0; i < 16; i++) { const u = i / 15, x = -30 + u * 62, up = -9 - Math.sin(u * Math.PI) * 13; rays += `M${x.toFixed(1)} ${up.toFixed(1)}q${(3 + r() * 4).toFixed(1)} ${(-3 - r() * 2).toFixed(1)} ${(8 + r() * 7).toFixed(1)} ${(-2 + r() * 3).toFixed(1)}`; if (i % 2) { const lo = 11 + Math.sin(u * Math.PI) * 9; rays += `M${x.toFixed(1)} ${lo.toFixed(1)}q${(4 + r() * 3).toFixed(1)} ${(2 + r() * 2).toFixed(1)} ${(10 + r() * 6).toFixed(1)} ${(-1 - r() * 3).toFixed(1)}`; } }
  return `<path d="M-40 10C-30 -10 -12 -25 8 -23C24 -22 35 -11 41 -5C31 13 14 24 -5 22C-20 21 -32 16 -40 10Z" fill="#070304"/><path d="${rays}" fill="none" stroke="#efe8e4" stroke-width="1" stroke-linecap="round" opacity=".85"/><path d="${SCLERA}" fill="#f3ece7"/><g clip-path="url(#${uid}s)"><path d="M-34 8C-24 -8 -10 -20 7 -19C22 -18 30 -9 35 -4L24 -1C14 -9 -8 -9 -20 3Z" fill="url(#${uid}d)"/><path d="${hatch}" stroke="#1a1415" stroke-width=".7" fill="none"/><path d="${veins}" stroke="#4a3f3f" stroke-width=".6" fill="none"/><g class="gaze"><circle cx="1" cy="-1" r="12.200" fill="#0a0506"/><circle cx="1" cy="-1" r="9.900" fill="${lead ? 'var(--accent)' : '#8f8988'}"/><g transform="translate(1 -1)"><path d="${spokes}" stroke="#120b0c" stroke-width=".8" fill="none"/><path d="M0 -8.600C4 -3 4 3 0 8.600C-4 3 -4 -3 0 -8.600Z" fill="#070304"/><path d="M-5.500 -4.500a7 7 0 0 1 3 -2.600" stroke="#fff" stroke-width="1.700" fill="none" stroke-linecap="round"/></g></g></g><path d="M-33 8C-25 -6 -10 -18.500 7 -17.500C21 -16.500 29 -8 34 -3" fill="none" stroke="#070304" stroke-width="4" stroke-linecap="round"/><path d="M-31 8C-24 13 -15 16.500 -5 16.500C12 18 25 9 32 -2" fill="none" stroke="#070304" stroke-width="2" stroke-linecap="round"/><path d="M-31 7l-6 3" stroke="#f3ece7" stroke-width="1.300" stroke-linecap="round"/>`;
}
// Now and then one eye blinks. Done with a timer, so nothing at all runs in between.
setInterval(() => { if (!st || st.quiet || document.hidden) return; const l = document.querySelectorAll('.ink .lid'); if (!l.length) return; const e = l[Math.random() * l.length | 0]; e.classList.add('blink'); setTimeout(() => e.classList.remove('blink'), 170); }, 1400);
addEventListener('pointermove', e => { const r = document.documentElement; r.style.setProperty('--lx', (e.clientX / innerWidth - .5) * 9 + 'px'); r.style.setProperty('--ly', (e.clientY / innerHeight - .5) * 6 + 'px'); });

/* Every font ships with Vigil under the SIL Open Font License. Each: name, file, weights, size on the clock, size as text, widest digit.
   Clock faces are scaled so 00:00 always fits where Grenze did. The widest digit is only for faces whose digits differ in width, so a running timer stays still. */
const FONTS = {
  cinzel: ['Cinzel', 'cinzel', '400 700', 85, 0, .63], pirata: ['Pirata One', 'pirata', '400 700', 80, 0, .43], metal: ['Metal Mania', 'metal', '400 700', 84, 0, .51], bebas: ['Bebas Neue', 'bebas', '400 700', 92],
  oswald: ['Oswald', 'oswald', '200 700', 80, 0, .54], rajdhani: ['Rajdhani', 'rajdhani', '400 700', 97, 0, .53], orbitron: ['Orbitron', 'orbitron', '400 900', 67, 0, .83], audiowide: ['Audiowide', 'audiowide', '400 700', 61, 0, .93],
  vt323: ['VT323', 'vt323', '400 700', 118], arcade: ['Press Start 2P', 'press-start-2p', '400 700', 48], mono: ['Space Mono', 'monob', '400 700', 78], playfair: ['Playfair Display', 'playfair-display', '400 900', 86, 0, .63],
  caveat: ['Caveat', 'caveat', '400 700', 115, 0, .46], comfortaa: ['Comfortaa', 'comfortaa', '300 700', 79, 98, .65], grotesk: ['Space Grotesk', 'space-grotesk', '300 700', 83, 100], montserrat: ['Montserrat', 'montserrat', '100 900', 81, 94],
  inter: ['Inter', 'inter', '100 900', 80, 97], nunito: ['Nunito', 'nunito', '200 1000', 88, 102], serif: ['Source Serif', 'source-serif-4', '200 900', 92, 103], jetbrains: ['JetBrains Mono', 'jetbrains-mono', '100 800', 80, 90],
};
const TEXTFONTS = Object.keys(FONTS).filter(k => FONTS[k][4]), pickFont = (k, list) => list.includes(k) ? k : null;
{ const s = document.createElement('style'), f = (n, [, file, w], size) => `@font-face{font-family:"${n}";src:url(../assets/fonts/${file}.woff2);font-weight:${w};size-adjust:${size}%}`;
  s.textContent = Object.entries(FONTS).map(([k, v]) => f(`Clock ${k}`, v, v[3]) + (v[4] ? f(`Text ${k}`, v, v[4]) : '')).join(''); document.head.append(s); }
const digits = v => [...v].map(c => /\d/.test(c) ? h('i', { class: 'dg' }, c) : c);

function dress() {
  const k = LOOKS[st.cfg.look] || LOOKS.omen, r = document.documentElement;
  r.style.setProperty('--tint', k.tint); r.style.setProperty('--accent', k.accent); r.style.setProperty('--smoke', k.smoke || 'transparent');
  const text = pickFont(st.cfg.font, TEXTFONTS), clock = pickFont(st.cfg.clockFont, Object.keys(FONTS)), easy = st.cfg.font === 'easy', put = (n, v) => v ? r.style.setProperty(n, v) : r.style.removeProperty(n);
  put('--body', text && `"Text ${text}", Instrument`); put('--head', text && `"Text ${text}", Instrument`); put('--show', clock && `"Clock ${clock}", Grenze`); put('--dg', clock && FONTS[clock][5] && (FONTS[clock][5] * FONTS[clock][3] / 100).toFixed(3) + 'em');
  r.className = [k.ink === 'dark' ? 'dark-ink' : '', st.cfg.glass, easy ? 'easy' : '', clock ? 'faced' : '', k.dark ? 'flat' : ''].join(' ').trim();
}
const watch = (keys, f) => { subs.push([keys, f]); };
async function boot(start) {
  st = await api.boot(); dress(); await document.fonts.ready.catch(() => {}); start();
  api.on(p => { Object.assign(st, p); if (p.cfg) dress(); for (const [k, f] of subs) if (k.some(x => x in p)) f(p); });
  subs.forEach(([, f]) => f({ ...st }));
}
const artUrl = id => `../assets/art/${LOOKS[id].art}`;
const two = n => String(n).padStart(2, '0'), mmss = s => { s = Math.max(0, Math.ceil(s)); const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, r = two(s % 60); return d ? `${d}d ${two(h)}:${two(m)}:${r}` : h ? `${h}:${two(m)}:${r}` : `${m}:${r}`; };
const songPos = m => !m ? 0 : m.playing ? Math.min(m.len || 1e9, m.pos + Math.max(0, Date.now() - m.at) / 1000) : m.pos;
const left = t => t.running ? Math.max(0, (t.ends - Date.now()) / 1000) : t.left;
const today = (d = new Date()) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'now' : m < 60 ? `${m} min` : m < 1440 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} d`; };
const url = p => p.startsWith('data:') ? p : 'file:///' + encodeURI(p.replace(/\\/g, '/').replace(/^\//, '')).replace(/[?#]/g, encodeURIComponent);
const slider = (v, f, label) => h('input', { type: 'range', min: 0, max: 100, value: Math.round(v * 100), 'aria-label': label, style: `--v:${Math.round(v * 100)}%`, oninput: e => { e.target.style.setProperty('--v', e.target.value + '%'); clearTimeout(e.target.t); e.target.t = setTimeout(() => f(e.target.value / 100), 40); } });
// App icons come from Windows itself. Until one arrives, or in the demo, the first letter stands in.
const seenIcons = {};
function appIcon(id, name, size, hwnd) {
  const el = h('div', { class: 'app', style: `width:${size}px;height:${size}px` });
  const show = s => { el.replaceChildren(s ? h('img', { src: s, alt: '', draggable: 'false' }) : h('span', { style: `font-size:${size * .46}px;--hue:${[...(name || '?')].reduce((a, c) => a + c.charCodeAt(0) * 37, 0) % 360}` }, (name || '?')[0].toUpperCase())); };
  if (id in seenIcons) show(seenIcons[id]); else { show(null); run('icon', id, hwnd).then(s => { if (s) seenIcons[id] = s; show(s); }).catch(() => {}); } return el;
}
const css = document.createElement('style'); css.textContent = `.app img{width:100%;height:100%;object-fit:contain}.app span{display:grid;place-items:center;width:100%;height:100%;border-radius:27%;font-family:var(--head);font-weight:700;color:#fff;background:linear-gradient(160deg,hsl(var(--hue) 52% 58%),hsl(var(--hue) 58% 38%))}`; document.head.append(css);
