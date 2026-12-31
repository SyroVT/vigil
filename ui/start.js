const q = document.getElementById('q'), body = document.getElementById('body'), foot = document.getElementById('foot'); let apps = [], hits = [], sel = 0, n = 0, sure = '';
const inkS = document.getElementById('ink'); let inkOf = null; const inkIn = () => { if (inkOf === st.cfg.eyes) return; inkOf = st.cfg.eyes; inkS.replaceChildren(...(inkOf === 'off' ? [] : [inkBand(780, 96, 2027, 24)])); };
const go = r => { run('hideStart'); r.path ? run('openPath', r.path) : run('launch', r.id); };
const JUNK = /uninstall|readme|release notes|documentation|website|help$|manual|\(online\)|on the web/i;
function home() {
  const pins = st.cfg.pins.map(p => apps.find(a => a.id === p.id) || p), rest = apps.filter(a => !JUNK.test(a.name)).sort((a, b) => a.name.localeCompare(b.name));
  body.replaceChildren(pins.length ? h('h2', {}, 'On your dock') : '', h('div', { class: 'grid' }, pins.map(a => h('button', { class: 'a', onclick: () => go(a) }, appIcon(a.id, a.name, 42), h('span', { class: 'n cut' }, a.name)))), h('h2', { style: 'margin-top:14px' }, 'Everything'), ...rest.map(row));
  // Icons for the long list are fetched only as they scroll into view.
  const see = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { see.unobserve(e.target); const a = e.target.app; e.target.firstChild.replaceWith(appIcon(a.id, a.name, 28)); } }), { root: body, rootMargin: '120px' }); body.querySelectorAll('.li').forEach(e => see.observe(e));
}
const row = (a, i) => { const pinned = st.cfg.pins.some(p => p.id === a.id), e = h('div', { class: 'li' + (hits.length && i === sel ? ' sel' : '') }, a.path ? ic('file', 26) : hits.length ? appIcon(a.id, a.name, 28) : h('div', { style: 'width:28px;height:28px' }), h('button', { class: 'grow', style: 'text-align:left;min-height:42px', onclick: () => go(a) }, h('div', { class: 'cut' }, a.name), a.path && h('div', { class: 'dim sm cut' }, a.path)), a.path ? btn('folder-open', 'Show in folder', () => { run('hideStart'); run('reveal', a.path); }) : btn(pinned ? 'pin-off' : 'pin', pinned ? 'Take off the dock' : 'Keep on the dock', () => run('pinApp', a))); e.app = a; return e; };
async function find() {
  const s = q.value.trim().toLowerCase(), k = ++n; if (!s) { hits = []; return home(); }
  const score = a => { const m = a.name.toLowerCase(); return m === s ? 0 : m.startsWith(s) ? 1 : m.split(/[\s-]+/).some(w => w.startsWith(s)) ? 2 : 3; };
  const found = apps.filter(a => a.name.toLowerCase().includes(s)).sort((a, b) => score(a) - score(b) || a.name.length - b.name.length).slice(0, 7); hits = found; sel = 0; show();
  if (s.length > 1) { const f = await run('files', s).catch(() => []) || []; if (k === n) { hits = [...found, ...f]; show(); } }
}
const show = () => body.replaceChildren(...(hits.length ? hits.map(row) : [h('p', { class: 'dim', style: 'padding:10px' }, `Nothing called \u201c${q.value}\u201d.`)]));
q.addEventListener('input', find); addEventListener('keydown', e => { if (e.key === 'Escape') run('hideStart', true); else if (e.key === 'Enter' && hits[sel] && e.target === q) go(hits[sel]); else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!hits.length) return; e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; show(); body.querySelector('.sel').scrollIntoView({ block: 'nearest' }); } });
// Restart and shut down need a second press, so nobody loses work to a stray click.
function drawFoot() { const p = (i, t, k, twice) => h('button', { class: 'b' + (sure === k ? ' end' : ''), onclick: () => { if (twice && sure !== k) { sure = k; drawFoot(); setTimeout(() => { sure = ''; drawFoot(); }, 4000); return; } run('hideStart'); run('power', k); } }, ic(i), sure === k ? `Press again to ${t.toLowerCase()}` : t); foot.replaceChildren(h('div', { class: 'grow nm cut' }, st.cfg.me.name), btn('settings', 'Vigil settings', () => { run('hideStart'); run('studio', 'looks'); }), p('lock', 'Lock', 'lock'), p('moon', 'Sleep', 'sleep'), p('rotate-ccw', 'Restart', 'restart', true), p('power', 'Shut down', 'off', true)); }
async function load() { apps = await run('apps').catch(() => []) || []; find(); }
boot(() => { load(); drawFoot(); watch(['cfg'], () => { inkIn(); drawFoot(); if (!q.value) home(); else find(); }); watch(['opened'], p => { if (!('opened' in p) || !p.opened) return; q.value = ''; sure = ''; drawFoot(); body.scrollTop = 0; if (!apps.length) load(); else find(); setTimeout(() => q.focus(), 30); }); });
