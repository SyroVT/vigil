const board = document.getElementById('board'), menu = document.getElementById('menu'), bar = document.getElementById('bar'), air = new Weather(document.getElementById('air'));
const els = new Map(); let shown = '', arranging = false;
function wallpaper() {
  const k = `${st.cfg.look}|${innerWidth}x${innerHeight}`, ph = document.getElementById('photo');
  ph.style.opacity = st.cfg.photo ? 1 : 0; if (st.cfg.photo) ph.style.backgroundImage = `url("${url(st.cfg.photo)}")`;
  let v = document.getElementById('film'); const film = st.cfg.photo && /\.(mp4|webm)$/i.test(st.cfg.photo) ? url(st.cfg.photo) : null;
  if (film) { ph.style.opacity = 0; if (!v) { v = h('video', { id: 'film', loop: true, playsinline: true }); v.muted = true; ph.after(v); } if (v.src !== film) { v.src = film; v.play().catch(() => {}); } } else if (v) { v.removeAttribute('src'); v.remove(); }
  const lk = LOOKS[st.cfg.look], pic = document.getElementById('art'); pic.style.opacity = lk.art && !st.cfg.photo ? 1 : 0; if (lk.art) pic.style.backgroundImage = `url("${artUrl(st.cfg.look)}")`;
  if (lk.art) { if (k !== shown) { shown = k; air.set(lk.fx); } } else if (k !== shown) { shown = k; const w = document.getElementById('wall'), d = devicePixelRatio * (st.demo ? .5 : 1), p = paint(st.cfg.look, Math.round(innerWidth * d), Math.round(innerHeight * d)); w.width = p.width; w.height = p.height; w.getContext('2d').drawImage(p, 0, 0); air.set(LOOKS[st.cfg.look].fx); }
}
// Moving air is only worth drawing when the desktop can be seen.
const breathe = () => { const seen = !st.quiet && !(st.front && st.front.max) && st.desk, on = st.cfg.fx && seen; for (const e of els.values()) if (e.card) e.card.air.play(seen && e.card.kind !== 'none'); air.play(on); const v = document.getElementById('film'); if (v) on || (!st.cfg.fx && !st.quiet && st.desk && !(st.front && st.front.max)) ? v.play().catch(() => {}) : v.pause(); document.getElementById('air').style.opacity = st.cfg.fx ? 1 : 0; };
function draw(w) { const el = els.get(w.id), d = WIDGETS[w.type]; if (!el || !d || st.quiet) return; const f = document.activeElement && el.contains(document.activeElement); if (f) document.activeElement.blur(); el.replaceChildren(btn('x', `Remove ${d.name}`, () => run('cfg', { widgets: st.cfg.widgets.filter(x => x.id !== w.id) }), 'gone'), ...[d.draw(el)].flat(9).filter(x => x != null && x !== false)); }
function place() {
  const want = new Set(st.cfg.widgets.map(w => w.id)); for (const [id, e] of els) if (!want.has(id)) { e.remove(); els.delete(id); }
  for (const w of st.cfg.widgets) { const d = WIDGETS[w.type]; if (!d) continue; let e = els.get(w.id); if (!e) { e = h('section', { class: `w ${d.cls || w.type} ${d.bare ? 'bare' : ''}`, 'aria-label': d.name }); e.addEventListener('pointerdown', ev => grab(ev, w.id)); board.append(e); els.set(w.id, e); draw(w); if (w.type === 'profile') grow.observe(e); }
    e.style.width = d.w + 'px'; e.style.top = Math.min(w.y, innerHeight - 60) + 'px'; e.style.left = e.style.right = ''; e.style[w.side === 'r' ? 'right' : 'left'] = Math.min(w.x, innerWidth - 80) + 'px'; }
  settle();
}
// A banner makes the card taller, so whatever sits under it makes room. Saved places are not touched.
const grow = new ResizeObserver(() => settle());
function settle() {
  if (arranging) return; const w = st.cfg.widgets.find(x => x.type === 'profile'), e = w && els.get(w.id); if (!e) return; const r = e.getBoundingClientRect(); let floor = r.bottom + (me().frame === 'none' ? 14 : 34);
  for (const x of st.cfg.widgets.filter(x => x !== w && x.y > w.y + 200).sort((a, b) => a.y - b.y)) { const o = els.get(x.id); if (!o) continue; const q = o.getBoundingClientRect(); if (q.right <= r.left || q.left >= r.right) continue; const y = Math.max(x.y, floor); o.style.top = Math.min(y, innerHeight - 60) + 'px'; if (y > x.y) floor = y + q.height + 14; else break; }
}
function grab(ev, id) {
  if (!arranging || ev.target.closest('.gone')) return; const e = els.get(id), r = e.getBoundingClientRect(), dx = ev.clientX - r.left, dy = ev.clientY - r.top; e.setPointerCapture(ev.pointerId); e.classList.add('held'); let x = r.left, y = r.top;
  const move = m => { x = Math.max(0, Math.min(innerWidth - r.width, Math.round((m.clientX - dx) / 8) * 8)); y = Math.max(0, Math.min(innerHeight - r.height, Math.round((m.clientY - dy) / 8) * 8)); e.style.right = ''; e.style.left = x + 'px'; e.style.top = y + 'px'; };
  const up = () => { e.removeEventListener('pointermove', move); e.classList.remove('held'); const side = x + r.width / 2 > innerWidth / 2 ? 'r' : 'l'; run('cfg', { widgets: st.cfg.widgets.map(w => w.id === id ? { ...w, side, y: Math.round(y), x: Math.round(side === 'r' ? innerWidth - x - r.width : x) } : w) }); };
  e.addEventListener('pointermove', move); e.addEventListener('pointerup', up, { once: true });
}
function arrange() { arranging = st.edit; document.body.classList.toggle('arrange', arranging); bar.hidden = !arranging; if (!arranging) return settle(); bar.replaceChildren(...Object.entries(WIDGETS).map(([t, d]) => h('button', { class: 'b', onclick: () => run('cfg', { widgets: [...st.cfg.widgets, { id: 'w' + Date.now(), type: t, side: 'l', x: Math.round((innerWidth - d.w) / 16) * 8, y: 200 }] }) }, ic(d.icon), d.name)), h('button', { class: 'b go', onclick: () => run('edit', false) }, ic('check'), 'Done')); }
addEventListener('contextmenu', e => { e.preventDefault(); const items = [['palette', 'Change the look', () => run('studio', 'looks')], ['layout-grid', arranging ? 'Finish arranging' : 'Arrange widgets', () => run('edit', !arranging)], ['pencil', 'Edit your card', () => run('studio', 'card')], ['image', 'Mood board', () => run('studio', 'board')], ['settings', 'Settings', () => run('studio', 'desktop')], ['monitor', 'Show the Windows desktop', () => run('desk', false)]];
  menu.replaceChildren(...items.map(([i, t, f]) => h('button', { onclick: () => { menu.hidden = true; f(); } }, ic(i), t))); menu.hidden = false; menu.style.left = Math.min(e.clientX, innerWidth - 245) + 'px'; menu.style.top = Math.min(e.clientY, innerHeight - 250) + 'px'; });
addEventListener('pointerdown', e => { if (!menu.contains(e.target)) menu.hidden = true; }); addEventListener('resize', () => { if (st) { wallpaper(); place(); } });
// The artwork leans a little with the pointer, which gives it depth for next to no work.
addEventListener('pointermove', e => { if (!st || arranging) return; document.getElementById('art').style.transform = `translate(${(.5 - e.clientX / innerWidth) * 22}px, ${(.5 - e.clientY / innerHeight) * 14}px)`; });
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); const p = [...e.dataTransfer.files].map(api.path).filter(Boolean); if (p.length) e.target.closest && e.target.closest('.profile .av') ? run('dropMe', p[0]) : run('shelfAdd', p); });
boot(() => {
  watch(['cfg'], () => { wallpaper(); place(); }); watch(['edit'], arrange);
  watch(['cfg', 'media', 'lyrics', 'weather', 'stats', 'quiet', 'messages', 'call', 'timer', 'friends', 'discord', 'claude'], p => { for (const w of st.cfg.widgets) { const d = WIDGETS[w.type]; if (d && (d.on.some(k => k in p) || 'quiet' in p)) draw(w); } });
  watch(['cfg', 'quiet', 'front', 'desk'], breathe);
  let last = ''; setInterval(() => { if (st.quiet || (st.front && st.front.max)) return; const m = new Date().getMinutes(), fresh = String(m) !== last; last = String(m); for (const w of st.cfg.widgets) { const d = WIDGETS[w.type]; if (!d) continue; if (w.type === 'profile' && !fresh) { const m = st.media, e = els.get(w.id), b = e && e.querySelector('#pb'), n = e && e.querySelector('#pn'); if (m && m.playing && b) { const p = songPos(m); b.style.width = (m.len ? p / m.len * 100 : 0) + '%'; n.textContent = `${mmss(p)} / ${mmss(m.len)}`; } continue; } if (w.type === 'discord' && !fresh) { const e = document.getElementById('dcd'); if (e && st.call) e.textContent = mmss((Date.now() - st.call.since) / 1000); continue; } if ((w.type === 'music' && st.media && st.media.playing) || (fresh && (d.tick || d.slow || w.type === 'moon'))) draw(w); } }, 1000);
});
