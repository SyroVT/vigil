const dock = document.getElementById('dock'), tip = document.getElementById('tip'), menu = document.getElementById('menu'), tray = document.getElementById('tray'), pet = document.getElementById('pet');
// fresh: the dock shows itself for a moment when Vigil starts. reach: how close the mouse has to come; only the very edge while an app is in the way.
let fresh = true, reach = 5, over = false, away = false, coat = '';
const at = (el, box) => { const r = el.getBoundingClientRect(); box.style.left = r.left + r.width / 2 + 'px'; };
const chatKey = i => ['whatsapp', 'discord', 'telegram', 'teams', 'slack', 'signal'].find(k => `${i.id} ${i.name}`.toLowerCase().includes(k));
function tile(i) {
  const k = chatKey(i), n = k ? st.messages.filter(m => m.app === k && !m.read).length : 0, f = st.front && i.wins.some(w => w.hwnd === st.front.hwnd);
  return h('button', { class: 't' + (f ? ' front' : ''), 'aria-label': i.name, onclick: () => { menu.hidden = tray.hidden = true; run('appClick', i.id); }, onmouseenter: e => { tip.textContent = i.wins.length === 1 ? i.wins[0].title : i.name; tip.hidden = !menu.hidden; at(e.currentTarget, tip); }, onmouseleave: () => tip.hidden = true,
    oncontextmenu: e => { e.preventDefault(); tip.hidden = tray.hidden = true; const go = (ic1, t, fn) => h('button', { onclick: () => { menu.hidden = true; zones(); fn(); } }, ic(ic1), t); menu.replaceChildren(...[go('plus', 'Open a new window', () => run('launch', i.id)), go(i.pinned ? 'pin-off' : 'pin', i.pinned ? 'Take off the dock' : 'Keep on the dock', () => run('pinApp', i)), i.wins.length && go('x', i.wins.length > 1 ? `Close ${i.wins.length} windows` : 'Close', () => run('appClose', i.id))].filter(Boolean)); menu.hidden = false; at(e.currentTarget, menu); zones(); } },
    appIcon(i.id, i.name, 42, i.wins[0] && i.wins[0].hwnd), i.wins.length ? h('div', { class: 'live' }, i.wins.slice(0, 3).map(() => h('i'))) : null, n ? h('span', { class: 'n' }, n > 9 ? '9+' : n) : null);
}
const small = (icon, label, f) => h('button', { class: 't x', title: label, 'aria-label': label, onclick: f }, ic(icon, 23));
function draw() {
  const pins = st.dock.filter(i => i.pinned), rest = st.dock.filter(i => !i.pinned), d = new Date(), hr = st.cfg.units === 12 ? d.getHours() % 12 || 12 : two(d.getHours());
  dock.replaceChildren(...[h('button', { class: 't x', title: 'Start', 'aria-label': 'Start', onclick: () => run('startMenu') }, logo(34)), h('i', { class: 'sep' }), ...pins.map(tile), ...(rest.length ? [h('i', { class: 'sep' }), ...rest.map(tile)] : []), h('i', { class: 'sep' }), st.cfg.trayApps && h('button', { id: 'more', class: 't x', title: 'Apps in the background', 'aria-label': 'Apps in the background', 'aria-expanded': String(!tray.hidden), onclick: () => { menu.hidden = tip.hidden = true; tray.hidden = !tray.hidden; background(); } }, ic('chevron-right', 23)), st.cfg.taskbar && small('app-window', 'Show the Windows taskbar and tray for a moment', () => run('peekTaskbar')), small('sliders-horizontal', 'Quick settings', () => run('tab', 'quick')), h('div', { class: 'clk' }, h('b', { id: 'c' }, `${hr}:${two(d.getMinutes())}`), h('span', { class: 'sm dim' }, d.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' })))].filter(Boolean));
  zones(); if (!pet.style.left) pet.style.left = dock.getBoundingClientRect().right - 190 + 'px';
}
// The apps behind the arrow on the Windows taskbar. Left, right and double click all go to the app, which opens its own window or menu.
function background() {
  const more = document.getElementById('more'); if (!more) tray.hidden = true; else more.setAttribute('aria-expanded', String(!tray.hidden));
  if (!tray.hidden) {
    const send = (i, how) => run('trayClick', i.key, how).catch(() => {}), say = i => i.tip || i.name || 'App';
    tray.replaceChildren(...(st.tray.length ? st.tray.map(i => h('button', { title: say(i), 'aria-label': say(i), onclick: e => send(i, e.detail === 2 ? 'double' : 'left'), oncontextmenu: e => { e.preventDefault(); send(i, 'right'); } }, h('img', { src: i.icon, alt: '', draggable: 'false' }))) : [h('span', { class: 'dim' }, 'Nothing is running in the background.')]));
    tray.classList.toggle('none', !st.tray.length); const r = more.getBoundingClientRect(), w = tray.offsetWidth / 2; tray.style.left = Math.max(w + 8, Math.min(innerWidth - w - 8, r.left + r.width / 2)) + 'px';
  }
  zones();
}
function zones() { const r = dock.getBoundingClientRect(), W = innerWidth, wd = dock.offsetWidth, x = (W - wd) / 2, z = away ? [{ x: x - 60, y: 330 - reach, w: wd + 120, h: reach }] : [{ x, y: 234, w: wd, h: 96 }]; if (!away && st.cfg.pet.on) { const p = parseFloat(pet.style.left) || 0; z.push({ x: p + 8, y: 200, w: 78, h: 50 }); } if (!menu.hidden) z.push({ x: x, y: 80, w: wd, h: 180 }); if (!tray.hidden) { const t = tray.getBoundingClientRect(); z.push({ x: t.left, y: t.top, w: t.width, h: 240 - t.top }); } api.run('zone', ['dock', z]); }
function tuck() { const f = st.front || {}; const a = !over && !fresh && menu.hidden && tray.hidden && (st.cfg.dockShow === 'near' || (st.cfg.dockShow === 'free' && !!f.dock)); reach = f.dock ? 5 : 46; if (a !== away) { away = a; document.body.classList.toggle('away', a); } zones(); }
// Icons swell towards the pointer, the way the Mac dock does.
dock.addEventListener('pointermove', e => { for (const t of dock.querySelectorAll('.t:not(.x)')) { const r = t.getBoundingClientRect(), d = Math.abs(e.clientX - r.left - r.width / 2); t.style.setProperty('--z', (1 + .34 * Math.max(0, Math.cos(Math.min(1, d / 120) * Math.PI / 2))).toFixed(3)); } });
dock.addEventListener('pointerleave', () => dock.querySelectorAll('.t').forEach(t => t.style.removeProperty('--z')));
// ---- The crow's day
let mood = '', busy = 0;
function feel() { const c = st.call, t = Date.now(); if (t < busy) return; const n = c && c.state === 'ringing' ? 'alert' : st.media && st.media.playing ? 'music' : st.timer && st.timer.mode === 'focus' ? '' : new Date().getHours() >= 22 || new Date().getHours() < 6 ? 'sleep' : mood === 'sleep' && Math.random() < .8 ? 'sleep' : Math.random() < .25 ? 'sleep' : ''; if (n !== mood) { mood = n; pet.classList.remove('music', 'sleep', 'alert', 'happy', 'walk'); if (n) pet.classList.add(n); } }
function stroll() { if (mood || st.quiet || away || Date.now() < busy || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const r = dock.getBoundingClientRect(), a = parseFloat(pet.style.left), b = r.left + 20 + Math.random() * (r.width - 130), s = Math.abs(b - a) / 55; pet.classList.toggle('flip', b < a); pet.classList.add('walk'); pet.style.transitionDuration = `${s}s, .32s`; pet.style.left = b + 'px'; busy = Date.now() + s * 1000; setTimeout(() => { pet.classList.remove('walk'); zones(); }, s * 1000); }
pet.addEventListener('click', () => { busy = Date.now() + 1400; pet.classList.remove('sleep'); pet.classList.add('happy'); setTimeout(() => pet.classList.remove('happy'), 1300); mood = 'x'; });
boot(() => {
  setTimeout(() => { fresh = false; tuck(); }, 4000);
  let sig = ''; watch(['dock', 'messages', 'cfg', 'front'], () => { const s = JSON.stringify([st.dock, st.messages.filter(m => !m.read).length, st.front && st.front.hwnd, st.cfg.units, st.cfg.trayApps, st.cfg.taskbar]); if (s !== sig) { sig = s; draw(); } });
  watch(['tray', 'cfg'], background);
  watch(['cfg'], () => { pet.hidden = !st.cfg.pet.on; pet.title = st.cfg.pet.name; if (coat !== st.cfg.pet.coat) { coat = st.cfg.pet.coat; pet.innerHTML = petSvg(coat); } });
  watch(['front', 'cfg'], tuck); watch(['media', 'call', 'timer'], feel); watch(['peek'], p => { if (p.peek && p.peek.kind === 'message') { busy = Date.now() + 2500; pet.classList.remove('sleep', 'music'); pet.classList.add('alert'); mood = 'alert'; setTimeout(feel, 2600); } });
  watch(['hover'], p => { if (!('hover' in p)) return; clearTimeout(tuck.t); if (p.hover) { over = true; tuck(); } else tuck.t = setTimeout(() => { over = false; menu.hidden = tip.hidden = tray.hidden = true; background(); tuck(); }, 350); });
  let m = new Date().getMinutes(); setInterval(() => { if (st.quiet) return; if (new Date().getMinutes() !== m) { m = new Date().getMinutes(); draw(); } feel(); if (Math.random() < .3) stroll(); }, 9000); addEventListener('resize', () => { pet.style.left = ''; draw(); });
});
