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
function inkBand(w, ht, seed, eyes, flip) {
  let q = seed; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, y = v => flip ? ht - v : v, p = [`M${-6} ${y(ht * .62)}`], n = Math.round(w / 9);
  for (let i = 0; i <= n; i++) { const x = i / n * w, arch = Math.sin(i / n * Math.PI), v = ht * (.52 - arch * .34) - r() * ht * .13; p.push(`L${(x + (r() - .5) * 5).toFixed(1)} ${y(v).toFixed(1)}`); }
  p.push(`L${w + 6} ${y(ht * .62)}`); for (let i = n; i >= 0; i--) { const x = i / n * w, drip = r() > .84 ? ht * (.10 + r() * .22) : r() * ht * .07; p.push(`L${(x + (r() - .5) * 3).toFixed(1)} ${y(ht * .74 + drip * (1 - Math.sin(i / n * Math.PI) * .4)).toFixed(1)}`); } p.push('Z');
  const list = []; for (let t = 0; t < 700 && list.length < eyes; t++) { const s = list.length ? .30 + r() * .34 : .98, x = list.length ? 12 + r() * (w - 24) : w * (.47 + r() * .06), top = ht * (.52 - Math.sin(x / w * Math.PI) * .34), v = list.length ? top + 9 * s + 5 + r() * Math.max(1, ht * .70 - top - 20 * s) : ht * .50; if (list.some(e => Math.abs(e.x - x) < (e.s + s) * 23 && Math.abs(e.v - v) < (e.s + s) * 13)) continue; list.push({ x, v, s, a: (r() - .5) * 38, d: r() * 7 }); }
  const g = list.map(e => `<g transform="translate(${e.x.toFixed(1)} ${y(e.v).toFixed(1)}) rotate(${e.a.toFixed(0)}) scale(${e.s.toFixed(2)})"><g class="lid" style="animation-delay:-${e.d.toFixed(1)}s"><path d="M-26 2Q-3 -20 26 -2Q5 20 -26 2Z" fill="#f4ece8"/><g class="gaze"><circle r="9.500" fill="none" stroke="#0a0405" stroke-width="2.200"/><circle r="5.200" fill="#0a0405"/><circle cx="2.600" cy="-3" r="1.600" fill="#fff"/></g><path d="M-20 -7L-25 -14M-9 -13L-11 -21M5 -14L7 -22M17 -9L23 -15" stroke="#f4ece8" stroke-width="1.800" stroke-linecap="round"/></g></g>`).join('');
  const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); e.setAttribute('class', 'ink'); e.setAttribute('viewBox', `0 0 ${w} ${ht}`); e.setAttribute('width', w); e.setAttribute('height', ht); e.setAttribute('aria-hidden', 'true'); e.innerHTML = `<path d="${p.join('')}" fill="#070304"/>${g}`; return e;
}
addEventListener('pointermove', e => { const r = document.documentElement; r.style.setProperty('--lx', (e.clientX / innerWidth - .5) * 9 + 'px'); r.style.setProperty('--ly', (e.clientY / innerHeight - .5) * 6 + 'px'); });

function dress() {
  const k = LOOKS[st.cfg.look] || LOOKS.omen, r = document.documentElement;
  r.style.setProperty('--tint', k.tint); r.style.setProperty('--accent', k.accent); r.style.setProperty('--smoke', k.smoke || 'transparent');
  r.className = [k.ink === 'dark' ? 'dark-ink' : '', st.cfg.glass, st.cfg.font === 'easy' ? 'easy' : '', k.dark ? 'flat' : ''].join(' ').trim();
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
