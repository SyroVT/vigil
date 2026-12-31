const board = document.getElementById('board'), menu = document.getElementById('menu'), bar = document.getElementById('bar'), air = new Weather(document.getElementById('air'));
const els = new Map(); let shown = '', arranging = false; const hum = new Sound(document.getElementById('hum'), { get: soundLook });
// Every monitor runs this page. st.me says which one this is, and only its own widgets are drawn here.
const here = () => PLACE.here(st.cfg.widgets, st.me, st.screens).map(w => PLACE.spot(w, st.me));
function wallpaper() {
  const k = `${st.cfg.look}|${innerWidth}x${innerHeight}`, ph = document.getElementById('photo');
  ph.style.opacity = st.cfg.photo ? 1 : 0; if (st.cfg.photo && !/\.(mp4|webm)$/i.test(st.cfg.photo)) ph.style.backgroundImage = `url("${url(st.wall || st.cfg.photo)}")`; else ph.style.backgroundImage = '';
  let v = document.getElementById('film'); const film = st.cfg.photo && /\.(mp4|webm)$/i.test(st.cfg.photo) ? url(st.cfg.photo) : null;
  if (film) { ph.style.opacity = 0; if (!v) { v = h('video', { id: 'film', loop: true, playsinline: true }); v.muted = true; ph.after(v); } if (v.src !== film) { v.src = film; v.play().catch(() => {}); } } else if (v) { v.removeAttribute('src'); v.remove(); }
  const lk = LOOKS[st.cfg.look], pic = document.getElementById('art'); pic.style.opacity = lk.art && !st.cfg.photo ? 1 : 0; pic.style.backgroundImage = lk.art && !st.cfg.photo ? `url("${artUrl(st.cfg.look)}")` : '';
  if (lk.art) { if (k !== shown) { shown = k; air.set(lk.fx); } } else if (k !== shown) { shown = k; const w = document.getElementById('wall'), d = devicePixelRatio * (st.demo ? .5 : 1), p = paint(st.cfg.look, Math.round(innerWidth * d), Math.round(innerHeight * d)); w.width = p.width; w.height = p.height; w.getContext('2d').drawImage(p, 0, 0); air.set(LOOKS[st.cfg.look].fx); }
}
// The wave along one edge of the screen. Monitor 1 only, since drawing it twice costs twice.
function edge() { const s = st.cfg.sound, e = document.getElementById('hum'), t = { low: 80, mid: 150, tall: 260 }[s.size] || 150, tall = s.at === 'left' || s.at === 'right'; e.hidden = s.at === 'off' || st.me !== 1; if (e.hidden) return; hum.o.at = s.at; e.className = s.at; hum.size(tall ? t : innerWidth, tall ? innerHeight : t); }
// Moving air is only worth drawing when the desktop can be seen.
const breathe = () => { const seen = !st.quiet && !(st.front && st.front.max) && st.desk, on = st.cfg.fx && seen; for (const e of els.values()) { if (e.card) e.card.air.play(seen && e.card.kind !== 'none'); if (e.hum) e.hum.play(seen); } hum.play(seen && st.cfg.sound.at !== 'off' && st.me === 1); air.play(on); const v = document.getElementById('film'); if (v) on || (!st.cfg.fx && !st.quiet && st.desk && !(st.front && st.front.max)) ? v.play().catch(() => {}) : v.pause(); document.getElementById('air').style.opacity = st.cfg.fx ? 1 : 0; };
function draw(w) { const el = els.get(w.id), d = WIDGETS[w.type]; if (!el || !d || st.quiet) return; const f = document.activeElement && el.contains(document.activeElement); if (f) document.activeElement.blur(); el.replaceChildren(btn('x', `Remove ${d.name}`, () => run('cfg', { widgets: st.cfg.widgets.filter(x => x.id !== w.id) }), 'gone'), el.mon, ...[d.draw(el)].flat(9).filter(x => x != null && x !== false)); }
function place() {
  const mine = here(), want = new Set(mine.map(w => w.id)); for (const [id, e] of els) if (!want.has(id)) { e.remove(); els.delete(id); }
  for (const w of mine) { const d = WIDGETS[w.type]; if (!d) continue; let e = els.get(w.id); if (!e) { e = h('section', { class: `w ${d.cls || w.type} ${d.bare ? 'bare' : ''}`, 'aria-label': d.name }); e.addEventListener('pointerdown', ev => grab(ev, w.id)); e.mon = h('button', { class: 'b mon', onclick: () => run('cfg', { widgets: st.cfg.widgets.map(x => x.id === w.id ? PLACE.send(x, x.screen === 2 ? 1 : 2) : x) }) }); board.append(e); els.set(w.id, e); draw(w); if (w.type === 'profile') grow.observe(e); }
    label(e.mon, w); e.style.width = d.w + 'px';
    // Not placed on monitor 2 yet: keep all of it in view, since that monitor may be smaller.
    const low = st.me === 2 && !w.two ? Math.max(0, innerHeight - e.offsetHeight - 12) : innerHeight - 60; e.style.top = Math.min(w.y, low) + 'px'; e.style.left = e.style.right = ''; if (w.side === 'c') e.style.left = Math.round(innerWidth / 2 - d.w / 2 + w.x) + 'px'; else e.style[w.side === 'r' ? 'right' : 'left'] = Math.min(w.x, innerWidth - 80) + 'px'; }
  settle();
}
// While arranging, each widget says which monitor it belongs to. Press it to change.
function label(b, w) { const n = w.screen === 2 ? 2 : 1, away = n !== st.me; b.replaceChildren(ic('monitor'), `Monitor ${n}`); b.classList.toggle('on', away); b.title = away ? `Moves to monitor ${n} when that is connected. Press to keep it on monitor ${st.me}.` : `Press to move it to monitor ${n === 1 ? 2 : 1}`; }
// A banner makes the card taller, so whatever sits under it makes room. Saved places are not touched.
const grow = new ResizeObserver(() => settle());
function settle() {
  if (arranging) return; const mine = here(), w = mine.find(x => x.type === 'profile'), e = w && els.get(w.id); if (!e) return; const r = e.getBoundingClientRect(); let floor = r.bottom + (me().frame === 'none' ? 14 : 34);
  for (const x of mine.filter(x => x !== w && x.y > w.y + 200).sort((a, b) => a.y - b.y)) { const o = els.get(x.id); if (!o) continue; const q = o.getBoundingClientRect(); if (q.right <= r.left || q.left >= r.right) continue; const y = Math.max(x.y, floor); o.style.top = Math.min(y, innerHeight - 60) + 'px'; if (y > x.y) floor = y + q.height + 14; else break; }
}
function grab(ev, id) {
  if (!arranging || ev.target.closest('.gone, .mon')) return; let mid = false; const near = [...els].filter(([k]) => k !== id).map(([, x]) => x.getBoundingClientRect()), e = els.get(id), r = e.getBoundingClientRect(), dx = ev.clientX - r.left, dy = ev.clientY - r.top; e.setPointerCapture(ev.pointerId); e.classList.add('held'); let x = r.left, y = r.top;
  const move = m => { const rx = m.clientX - dx, ry = m.clientY - dy, on = st.cfg.guides && !m.altKey, a = on && snap(rx, r.width, innerWidth, near.map(n => [n.left, n.left + n.width / 2, n.right])), b = on && snap(ry, r.height, innerHeight, near.map(n => [n.top, n.top + n.height / 2, n.bottom])); mid = !!(a && a.mid); guide(a, b);
    x = Math.max(0, Math.min(innerWidth - r.width, a ? a.to : Math.round(rx / 8) * 8)); y = Math.max(0, Math.min(innerHeight - r.height, b ? b.to : Math.round(ry / 8) * 8)); e.style.right = ''; e.style.left = x + 'px'; e.style.top = y + 'px'; };
  const up = () => { e.removeEventListener('pointermove', move); e.classList.remove('held'); guide(); const side = mid ? 'c' : x + r.width / 2 > innerWidth / 2 ? 'r' : 'l'; run('cfg', { widgets: st.cfg.widgets.map(w => w.id === id ? PLACE.move(w, st.me, { side, y: Math.round(y), x: mid ? 0 : Math.round(side === 'r' ? innerWidth - x - r.width : x) }) : w) }); };
  e.addEventListener('pointermove', move); e.addEventListener('pointerup', up, { once: true });
}
// Lines through the middle of the screen while arranging. A widget clicks onto them, and onto the edges and middles of other widgets. Hold Alt to move freely.
const lines = ['mx', 'my', 'sx', 'sy'].map(c => h('i', { class: 'gd ' + c })); document.body.append(...lines);
function snap(pos, size, full, near) {
  let best = null, far = 15; const tryAt = (at, to, mid) => { const d = Math.abs(to - pos); if (d < (mid ? 15 : 8) && d < far) { far = d; best = { at, to: Math.round(to), mid }; } };
  tryAt(full / 2, full / 2 - size / 2, true); if (best) return best;
  for (const [a, c, b] of near) { tryAt(a, a); tryAt(b, b - size); tryAt(c, c - size / 2); } return best;
}
function guide(a, b) { const show = arranging && st.cfg.guides; lines[0].hidden = lines[1].hidden = !show; lines[0].classList.toggle('on', !!(a && a.mid)); lines[1].classList.toggle('on', !!(b && b.mid)); lines[2].hidden = !(a && !a.mid); lines[3].hidden = !(b && !b.mid); if (a) lines[2].style.left = a.at + 'px'; if (b) lines[3].style.top = b.at + 'px'; }
function arrange() { arranging = st.edit; document.body.classList.toggle('arrange', arranging); bar.hidden = !arranging; guide(); if (!arranging) return settle(); bar.replaceChildren(...Object.entries(WIDGETS).map(([t, d]) => h('button', { class: 'b', onclick: () => run('cfg', { widgets: [...st.cfg.widgets, { id: 'w' + Date.now(), type: t, screen: st.me, side: 'l', x: Math.round((innerWidth - d.w) / 16) * 8, y: 200 }] }) }, ic(d.icon), d.name)), h('button', { class: 'b' + (st.cfg.guides ? ' on' : ''), 'aria-pressed': String(st.cfg.guides), title: 'Hold Alt to move without them', onclick: () => run('cfg', { guides: !st.cfg.guides }) }, ic('move'), 'Guide lines'), h('button', { class: 'b go', onclick: () => run('edit', false) }, ic('check'), 'Done')); }
addEventListener('contextmenu', e => { e.preventDefault(); const items = [['palette', 'Change the look', () => run('studio', 'looks')], ['layout-grid', arranging ? 'Finish arranging' : 'Arrange widgets', () => run('edit', !arranging)], ['pencil', 'Edit your card', () => run('studio', 'card')], ['image', 'Mood board', () => run('studio', 'board')], ['settings', 'Settings', () => run('studio', 'desktop')], ['monitor', 'Show the Windows desktop', () => run('desk', false)]];
  menu.replaceChildren(...items.map(([i, t, f]) => h('button', { onclick: () => { menu.hidden = true; f(); } }, ic(i), t))); menu.hidden = false; menu.style.left = Math.min(e.clientX, innerWidth - 245) + 'px'; menu.style.top = Math.min(e.clientY, innerHeight - 250) + 'px'; });
addEventListener('pointerdown', e => { if (!menu.contains(e.target)) menu.hidden = true; }); addEventListener('resize', () => { if (st) { wallpaper(); place(); edge(); } });
// The artwork leans a little with the pointer, which gives it depth for next to no work.
addEventListener('pointermove', e => { if (!st || arranging || st.cfg.photo) return; document.getElementById('art').style.transform = `translate(${(.5 - e.clientX / innerWidth) * 22}px, ${(.5 - e.clientY / innerHeight) * 14}px)`; });
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); const p = [...e.dataTransfer.files].map(api.path).filter(Boolean); if (p.length) e.target.closest && e.target.closest('.profile .av') ? run('dropMe', p[0]) : run('shelfAdd', p); });
boot(() => {
  watch(['cfg', 'wall', 'screens'], () => { wallpaper(); place(); breathe(); }); watch(['edit', 'cfg'], p => { if ('edit' in p || arranging) arrange(); }); watch(['cfg'], edge); watch(['sound'], () => { if (!st.sound) return; hum.hear(st.sound); for (const e of els.values()) if (e.hum) e.hum.hear(st.sound); });
  watch(['cfg', 'media', 'lyrics', 'weather', 'stats', 'quiet', 'messages', 'call', 'timer', 'friends', 'discord', 'claude'], p => { for (const w of here()) { const d = WIDGETS[w.type]; if (d && (d.on.some(k => k in p) || 'quiet' in p)) draw(w); } });
  watch(['cfg', 'quiet', 'front', 'desk'], breathe);
  let last = ''; setInterval(() => { if (st.quiet || (st.front && st.front.max)) return; const m = new Date().getMinutes(), fresh = String(m) !== last; last = String(m); for (const w of here()) { const d = WIDGETS[w.type]; if (!d) continue; if (w.type === 'profile' && !fresh) { const m = st.media, e = els.get(w.id), b = e && e.querySelector('#pb'), n = e && e.querySelector('#pn'); if (m && m.playing && b) { const p = songPos(m); b.style.width = (m.len ? p / m.len * 100 : 0) + '%'; n.textContent = `${mmss(p)} / ${mmss(m.len)}`; } continue; } if (w.type === 'track' && !fresh) { const m = st.media, b = els.get(w.id)?.querySelector('.sb'); if (m && m.playing && m.len && b) b.style.width = songPos(m) / m.len * 100 + '%'; continue; } if (w.type === 'discord' && !fresh) { const e = document.getElementById('dcd'); if (e && st.call) e.textContent = mmss((Date.now() - st.call.since) / 1000); continue; } if ((w.type === 'music' && st.media && st.media.playing) || (fresh && (d.tick || d.slow || w.type === 'moon'))) draw(w); } }, 1000);
});
