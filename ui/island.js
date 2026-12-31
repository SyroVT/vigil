const isle = document.getElementById('isle'), page = document.getElementById('page'), tabsEl = document.getElementById('tabs');
let tab = 'music', open = false, held = 0, closing, query = '', results = [];
const APPNAME = { whatsapp: 'WhatsApp', discord: 'Discord', telegram: 'Telegram', teams: 'Teams', zoom: 'Zoom', slack: 'Slack', signal: 'Signal' };
toast = m => { const t = document.getElementById('toast'); t.textContent = m; t.className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(() => t.className = '', 5200); };
const TABS = { call: ['phone', 'Call'], music: ['music', 'Music'], chat: ['message-circle', 'Messages'], find: ['search', 'Find'], sound: ['volume-2', 'Sound'], timer: ['timer', 'Focus timer'], tasks: ['list-checks', 'Tasks and note'], clips: ['clipboard', 'Copied'], shelf: ['folder-open', 'Shelf'], quick: ['sliders-horizontal', 'Quick settings'] };
const HEIGHT = { call: 248, music: 222, chat: 330, find: 390, sound: 300, timer: 200, tasks: 310, clips: 206, shelf: 206, quick: 248 };
const none = (icon, t) => h('div', { class: 'row dim', style: 'height:100%;justify-content:center' }, ic(icon), t);

const PAGES = {
  music() {
    const m = st.media; if (!m || !m.title) return none('music', 'Play a song in any app and it shows up here, with its words.');
    const p = songPos(m);
    return h('div', { class: 'song' }, h('div', { class: 'art', style: m.art ? `background-image:url("${m.art}")` : '' }, !m.art && ic('music', 40)), h('div', { class: 'grow', style: 'display:flex;flex-direction:column;justify-content:space-between;height:150px' },
      h('div', { class: 'row' }, h('div', { class: 'grow' }, h('div', { class: 'h cut', style: 'font-size:18px' }, m.title), h('div', { class: 'dim cut' }, m.artist)), btn('skip-back', 'Previous', () => run('media', 'prev')), btn(m.playing ? 'pause' : 'play', m.playing ? 'Pause' : 'Play', () => run('media', 'toggle'), 'go'), btn('skip-forward', 'Next', () => run('media', 'next'))),
      st.lyrics.length ? h('div', { class: 'words', style: 'height:78px' }, h('div', { id: 'lines' }, st.lyrics.map(l => h('p', { onclick: () => run('media', 'seek', l.t) }, l.words || '♪')))) : h('div', { class: 'dim' }, 'No words found for this one.'),
      h('div', { class: 'row sm dim' }, h('span', { id: 'now' }, mmss(p)), h('input', { id: 'seek', type: 'range', min: 0, max: Math.max(1, Math.round(m.len)), value: Math.round(p), 'aria-label': 'Song position', style: `--v:${p / (m.len || 1) * 100}%`, onchange: e => run('media', 'seek', +e.target.value) }), h('span', {}, mmss(m.len)))));
  },
  chat() {
    const l = st.messages; if (!l.length) return none('message-circle', 'WhatsApp, Discord and Telegram messages land here.');
    return h('div', { class: 'list scroll' }, l.map(m => h('div', { class: 'item' }, appIcon(m.aumid, m.appName, 32), h('button', { class: 'grow', style: 'text-align:left', onclick: () => run('openChat', m.app) }, h('div', { class: 'row' }, h('span', { class: 'h cut' }, m.from), h('span', { class: 'dim sm' }, ago(m.at))), h('div', { class: 'dim cut' }, m.text)), btn('x', 'Dismiss', () => run('dismiss', m.id)))));
  },
  call() {
    const c = st.call; if (!c) return none('phone', 'No call right now.');
    if (c.state === 'ringing') return h('div', { style: 'text-align:center;padding-top:26px' }, h('div', { class: 'h', style: 'font-size:26px' }, c.title), h('div', { class: 'dim', style: 'margin:4px 0 20px' }, `is calling on ${c.appName}`), callButtons(c, true));
    return h('div', {}, h('div', { class: 'row', style: 'margin-bottom:14px' }, h('i', { class: 'livedot' }), h('div', { class: 'grow' }, h('span', { class: 'h', style: 'font-size:19px' }, c.title), h('span', { class: 'dim', style: 'margin-left:9px' }, c.appName)), h('span', { id: 'dur', class: 'h' }, mmss((Date.now() - c.since) / 1000))),
      h('div', { class: 'people', style: 'min-height:86px' }, c.people.length ? c.people.slice(0, 7).map(p => h('div', { class: 'who' + (p.talking ? ' talk' : '') }, h('div', { class: 'face', style: p.avatar ? `background-image:url("${p.avatar}")` : '' }, !p.avatar && p.name[0], p.muted && h('span', { class: 'm' }, ic('mic-off', 13))), h('div', { class: 'cut' }, p.name))) : h('div', { class: 'dim' }, c.app === 'discord' ? 'Connect Discord in Settings to see who is here and who is talking.' : 'Mute here switches your microphone off for every app.')),
      h('div', { style: 'margin-top:14px' }, callButtons(c, true)));
  },
  find() {
    const box = h('input', { class: 'field', id: 'q', placeholder: 'Find an app or a file', value: query, 'aria-label': 'Find an app or a file', oninput: e => { query = e.target.value; search(); }, onkeydown: e => { if (e.key === 'Enter' && results[0]) go(results[0]); if (e.key === 'Escape') shut(); } });
    return h('div', { style: 'height:100%;display:flex;flex-direction:column;gap:10px' }, box, h('div', { class: 'list scroll', id: 'hits' }));
  },
  sound() {
    const a = st.audio; if (!a) return none('volume-2', 'Waiting for Windows sound.');
    return h('div', { class: 'list scroll' }, h('div', { class: 'item' }, btn(a.muted ? 'volume-x' : 'volume-2', a.muted ? 'Unmute' : 'Mute', () => run('mute', !a.muted), a.muted ? 'on' : ''), h('span', { class: 'h', style: 'width:130px' }, 'Everything'), slider(a.volume, v => run('volume', v), 'Main volume')),
      (a.apps || []).map(x => { const n = x.app.split(/[\\/]/).pop().replace(/\.exe$/i, ''); return h('div', { class: 'item' }, appIcon(x.app, n, 30), h('span', { class: 'cut', style: 'width:130px' }, n), slider(x.v, v => run('appVolume', x.app, v), `${n} volume`)); }));
  },
  timer() {
    const t = st.timer, f = st.cfg.focusMins;
    if (!t) return h('div', { class: 'row', style: 'height:100%;gap:22px' }, h('div', { class: 'grow' }, h('div', { class: 'time' }, `${f}:00`), h('div', { class: 'dim', style: 'margin-top:8px' }, `${st.cfg.pet.name} puts away ${st.cfg.blocklist.slice(0, 3).join(', ')} while you focus.`)), h('div', { style: 'display:grid;gap:8px;grid-template-columns:repeat(3,auto)' }, [15, 25, 50].map(m => h('button', { class: 'b' + (m === f ? ' on' : ''), onclick: () => run('cfg', { focusMins: m }) }, `${m} min`)), h('button', { class: 'b go', style: 'grid-column:1/-1;min-height:42px', onclick: () => run('timer', 'start') }, ic('play'), 'Start focus'), h('button', { class: 'b', style: 'grid-column:1/-1', onclick: () => run('timer', 'plain', 5) }, 'Just a 5 minute timer')));
    return h('div', { class: 'row', style: 'height:100%;gap:22px' }, h('div', {}, h('div', { class: 'time', id: 'clock' }, ...digits(mmss(left(t)))), h('div', { class: 'h', style: 'margin-top:8px' }, t.mode === 'focus' ? 'Focus' : t.mode === 'break' ? 'Break' : 'Timer')), h('div', { class: 'grow', id: 'twall' }, wall(24, Math.round((1 - left(t) / t.total) * 24), 12, 5)), h('div', { style: 'display:grid;gap:8px' }, h('button', { class: 'b go', onclick: () => run('timer', t.running ? 'pause' : 'resume') }, ic(t.running ? 'pause' : 'play'), t.running ? 'Pause' : 'Resume'), h('button', { class: 'b', onclick: () => run('timer', 'stop') }, 'Stop')));
  },
  tasks() {
    const add = h('input', { class: 'field', placeholder: 'Add a task, then Enter', 'aria-label': 'Add a task', onkeydown: async e => { if (e.key === 'Enter' && e.target.value.trim()) { await run('task', 'add', e.target.value.trim()); page.querySelector('.field').focus(); } } });
    return h('div', { class: 'two' }, h('div', { style: 'display:flex;flex-direction:column;min-height:0;gap:8px' }, add, h('div', { class: 'scroll grow' }, st.cfg.tasks.map(t => h('div', { class: 'row' }, h('button', { class: 'tk grow' + (t.done ? ' done' : ''), onclick: () => run('task', 'toggle', t.id) }, block(t.done, 19), h('span', { class: 'cut' }, t.text)), btn('x', 'Delete task', () => run('task', 'del', t.id))))), st.cfg.tasks.some(t => t.done) && h('button', { class: 'b', onclick: () => run('task', 'clear') }, 'Clear finished')),
      h('textarea', { placeholder: 'A note that stays on your desktop', 'aria-label': 'Note', oninput: e => { clearTimeout(PAGES.saving); const v = e.target.value; PAGES.saving = setTimeout(() => run('cfg', { notes: v }), 500); } }, st.cfg.notes));
  },
  clips() {
    if (!st.clips.length) return none('clipboard', 'The last 24 things you copy wait here. Passwords from a password manager are skipped.');
    return h('div', { class: 'cards scroll' }, st.clips.map(c => h('button', { class: 'card', title: 'Copy again', onclick: async () => { await run('copy', c.id); shut(); } }, c.kind === 'image' ? h('div', { class: 'pic', style: `height:100%;background-image:url("${c.src}")` }) : h('div', { class: 'tx' }, c.text.slice(0, 240)))));
  },
  shelf() {
    if (!st.shelf.length) return none('folder-open', 'Drop files here to carry them somewhere else.');
    return h('div', { class: 'cards scroll' }, st.shelf.map(f => h('div', { class: 'card', draggable: 'true', title: f.name, ondragstart: e => { e.preventDefault(); api.drag(f.path); }, ondblclick: () => run('openPath', f.path) }, h('div', { class: 'pic', style: f.src ? `background-image:url("${f.src}")` : '' }, !f.src && ic('file', 34)), h('div', { class: 'sm cut' }, f.name), btn('x', 'Take off the shelf', () => run('shelfDrop', f.path)))));
  },
  quick() {
    const a = st.audio || {}, tile = (icon, t, on, f) => h('button', { class: 'tile' + (on ? ' on' : ''), 'aria-pressed': String(!!on), onclick: f }, ic(icon), t);
    const wrap = h('div', {}, h('div', { class: 'tiles' }, tile(a.micMuted ? 'mic-off' : 'mic', a.micMuted ? 'Mic is off' : 'Mic is on', a.micMuted, () => run('mic', !a.micMuted)), tile('moon', 'Warm screen', st.warm, () => run('warm', !st.warm)), tile('wifi', 'Wi-Fi', false, () => run('settings', 'ms-availablenetworks:')), tile(st.recording ? 'circle-stop' : 'video', st.recording ? 'Stop recording' : 'Record screen', st.recording, record),
      tile('palette', 'Looks', false, () => run('studio', 'looks')), tile('image', 'Mood board', false, () => run('studio', 'board')), tile('layout-grid', st.cfg.taskbar ? 'Show taskbar briefly' : 'Hide the taskbar', false, () => st.cfg.taskbar ? run('peekTaskbar') : run('cfg', { taskbar: true })), tile('settings', 'Settings', false, () => run('studio', 'desktop'))),
      h('div', { class: 'row' }, ic('volume-2'), slider(a.volume || 0, v => run('volume', v), 'Volume'), ic('sun'), h('span', { id: 'bri', class: 'grow row' })));
    api.run('brightness', []).then(r => { const e = wrap.querySelector('#bri'); if (e) e.replaceChildren(typeof r.ok === 'number' ? slider(r.ok, v => run('brightness', v), 'Brightness') : h('span', { class: 'dim sm', title: r.error || '' }, 'Set brightness on the screen')); }); return wrap;
  },
};
function callButtons(c, wide) {
  if (c.state === 'ringing') return h('div', { class: 'row', style: 'justify-content:center' }, c.can.answer ? [h('button', { class: 'b end', onclick: () => run('callDecline') }, ic('phone-off'), wide && 'Decline'), h('button', { class: 'b go', onclick: () => run('callAnswer') }, ic('phone'), wide && 'Answer')] : h('button', { class: 'b go', onclick: () => run('openChat', c.app) }, `Open ${c.appName}`));
  return h('div', { class: 'row' }, h('button', { class: 'b' + (c.muted ? ' on' : ''), title: c.muted ? 'Unmute' : 'Mute', 'aria-label': c.muted ? 'Unmute' : 'Mute', onclick: () => run('callMute') }, ic(c.muted ? 'mic-off' : 'mic'), wide && (c.muted ? 'Unmute' : 'Mute')), c.can.deafen && h('button', { class: 'b' + (c.deaf ? ' on' : ''), title: 'Deafen', 'aria-label': 'Deafen', onclick: () => run('callDeafen') }, ic(c.deaf ? 'headphone-off' : 'headphones'), wide && (c.deaf ? 'Undeafen' : 'Deafen')), wide && APPNAME[c.app] && h('button', { class: 'b', onclick: () => run('openChat', c.app) }, `Open ${c.appName}`), c.can.leave && h('button', { class: 'b end', style: wide ? 'margin-left:auto' : '', title: 'Leave call', 'aria-label': 'Leave call', onclick: () => run('callLeave') }, ic('phone-off'), wide && 'Leave'));
}
let rec; async function record() {
  if (rec) return rec.stop();
  try { const s = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 60 }, audio: true }).catch(() => navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 60 } })), bits = [];
    rec = new MediaRecorder(s, { mimeType: 'video/webm;codecs=vp9,opus', videoBitsPerSecond: 12e6 }); rec.ondataavailable = e => bits.push(e.data); rec.onstop = async () => { s.getTracks().forEach(t => t.stop()); rec = null; run('recording', false); await run('recorded', await new Blob(bits).arrayBuffer()); }; rec.start(1000); run('recording', true); shut(); } catch (e) { rec = null; toast('Could not record the screen: ' + e.message); }
}
let sid = 0; async function search() {
  const n = ++sid, q = query.trim().toLowerCase(), apps = await run('apps').catch(() => []) || []; const hit = (q ? apps.filter(a => a.name.toLowerCase().includes(q)).sort((a, b) => a.name.toLowerCase().indexOf(q) - b.name.toLowerCase().indexOf(q)) : apps.filter(a => st.cfg.pins.some(p => p.id === a.id))).slice(0, 6);
  if (n !== sid) return; results = hit; show(); if (q.length > 1) { const f = await run('files', q).catch(() => []) || []; if (n === sid) { results = [...hit, ...f]; show(); } }
  function show() { const el = document.getElementById('hits'); if (!el) return; el.replaceChildren(...results.map(r => { const pinned = st.cfg.pins.some(p => p.id === r.id); return h('div', { class: 'item' }, r.path ? ic('file', 26) : appIcon(r.id, r.name, 30), h('button', { class: 'grow', style: 'text-align:left', onclick: () => go(r) }, h('div', { class: 'cut' }, r.name), r.path && h('div', { class: 'dim sm cut' }, r.path)), r.path ? btn('folder-open', 'Show in folder', () => run('reveal', r.path)) : btn(pinned ? 'pin-off' : 'pin', pinned ? 'Take off the dock' : 'Keep on the dock', () => run('pinApp', r).then(search))); })); if (!results.length) el.replaceChildren(h('div', { class: 'dim', style: 'padding:8px' }, q ? `Nothing called “${query}”.` : 'Type a few letters.')); }
}
const go = r => { r.path ? run('openPath', r.path) : run('launch', r.id); query = ''; shut(); };

function drawTabs() { tabsEl.replaceChildren(...Object.entries(TABS).filter(([k]) => k !== 'call' || st.call).map(([k, [i, n]]) => btn(i, n, () => pick(k), `${k === tab ? 'on' : ''} ${k === 'quick' ? 'push' : ''} ${k === 'chat' && st.messages.some(m => !m.read) && k !== tab ? 'dot' : ''}`))); }
function pick(k) { const was = tab; tab = k; if (was === 'sound' || k === 'sound') run('watchAudio', k === 'sound' && open); isle.style.setProperty('--ph', HEIGHT[k] + 'px'); drawTabs(); drawPage(); zones(); if (k === 'find') { search(); setTimeout(() => document.getElementById('q')?.focus(), 60); } }
function drawPage() { if (!open) return; page.replaceChildren(PAGES[tab]()); follow(true); }
function drawPill() {
  const p = document.getElementById('pill'), c = st.call, t = st.timer, m = st.media; let k;
  if (c && c.state === 'live') k = [h('i', { class: 'livedot' }), h('span', { class: 'grow cut' }, c.title), c.muted && ic('mic-off', 15), h('span', { id: 'pd' }, mmss((Date.now() - c.since) / 1000))];
  else if (t) k = [ic(t.mode === 'break' ? 'coffee' : 'timer', 16), h('span', { class: 'grow cut' }, t.mode === 'focus' ? 'Focus' : t.mode === 'break' ? 'Break' : 'Timer'), h('span', { id: 'pt' }, mmss(left(t)))];
  else if (m && m.title && m.playing) k = [m.art ? h('div', { class: 'art', style: `background-image:url("${m.art}")` }) : ic('music', 16), h('span', { class: 'grow cut' }, m.title)];
  else { const d = new Date(); k = [h('span', { class: 'grow' }, d.toLocaleDateString('en-ZA', { weekday: 'short', day: 'numeric', month: 'short' })), st.weather && h('span', { class: 'row', style: 'gap:5px' }, ic(st.weather.icon, 16), `${st.weather.temp}°`), h('span', {}, d.toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit', hour12: st.cfg.units === 12 }))]; }
  const hush = !(st.cfg.sound.pill && m && m.title && m.playing && !c); pillHum.c.hidden = hush; k.unshift(block(!!(st.messages.some(x => !x.read) || c || t))); if (st.recording) k.unshift(h('i', { class: 'livedot', style: 'background:#ff5a47' })); p.replaceChildren(pillHum.c, ...k.filter(Boolean)); humming();
}
// The same wave, tiny, along the bottom of the pill.
const pillHum = new Sound(h('canvas', { id: 'ph' }), { fps: 30, get: soundLook }); pillHum.c.width = 250; pillHum.c.height = 11;
const humming = () => pillHum.play(!pillHum.c.hidden && !open && !st.quiet && !st.peek && !isle.classList.contains('tuck'));
function drawPeek() {
  const e = document.getElementById('peek'), p = st.peek; isle.classList.toggle('peek', !!p); isle.classList.toggle('call', !!p && p.kind === 'call'); if (!p) return zones();
  if (p.kind === 'message') e.replaceChildren(appIcon(p.aumid, p.appName, 42), h('button', { class: 'grow', style: 'text-align:left', onclick: () => run('openChat', p.app) }, h('div', { class: 'h cut' }, p.from), h('div', { class: 'txt dim' }, p.text)), btn('x', 'Dismiss', () => run('dismiss', p.id)));
  else if (p.kind === 'call' && st.call) { const c = st.call; e.replaceChildren(appIcon(c.app, c.appName, 46), h('div', { class: 'grow' }, h('div', { class: 'h cut', style: 'font-size:17px' }, c.title), h('div', { class: 'dim cut' }, c.state === 'ringing' ? `Calling on ${c.appName}` : c.people.length ? c.people.map(x => x.name).join(', ') : `On a call in ${c.appName}`)), callButtons(c, false)); }
  else if (p.kind === 'call') { isle.classList.remove('peek', 'call'); }
  else e.replaceChildren(ic(p.icon, 28), h('div', { class: 'grow' }, h('div', { class: 'h' }, p.title), h('div', { class: 'dim' }, p.text)));
  zones();
}
const inkEl = document.getElementById('ink'); let inkOf = null; const inkIn = () => { if (inkOf === st.cfg.eyes) return; inkOf = st.cfg.eyes; inkEl.replaceChildren(...(inkOf === 'off' ? [] : [inkBand(720, 92, 1337, 26)])); document.body.classList.toggle('plain', inkOf === 'off'); zones(); };
// Tell the main process which part of this see-through window takes clicks.
function zones() {
  const tuck = isle.classList.contains('tuck') && !open && !st.peek, w = open ? 660 : st.peek ? (st.peek.kind === 'call' ? 480 : 440) : 250, ht = open ? HEIGHT[tab] : st.peek ? 84 : 34;
  inkEl.className = open ? 'on' : st.peek ? 'on small' : '';
  api.run('zone', ['island', [tuck ? { x: 265, y: 0, w: 250, h: 6 } : { x: (780 - w) / 2, y: 0, w, h: ht + (open ? 64 : st.peek ? 48 : 10) }]]);
}
function tuck() { const f = st.front || {}; isle.classList.toggle('tuck', st.cfg.islandTuck && !!(f.top || (f.max && !f.mine)) && !open && !st.peek && !(st.call && st.call.state === 'live') && !st.timer); zones(); humming(); }
function show(k) { if (!open) { open = true; isle.classList.add('open'); pick(k || (st.call ? 'call' : tab === 'call' ? 'music' : tab)); } tuck(); }
function shut() { open = false; isle.classList.remove('open'); if (tab === 'sound') run('watchAudio', false); setTimeout(() => { if (!open) page.replaceChildren(); }, 250); tuck(); zones(); }
isle.addEventListener('dragenter', () => { show('shelf'); if (tab !== 'shelf') pick('shelf'); }); addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); const p = [...e.dataTransfer.files].map(api.path).filter(Boolean); if (p.length) run('shelfAdd', p); }); addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });
document.getElementById('pill').addEventListener('click', () => show());
let lastLine = -1; function follow(now) {
  if (!open) return; if (tab === 'music' && st.media) { const p = songPos(st.media), l = document.getElementById('lines'), n = document.getElementById('now'), s = document.getElementById('seek'); if (n) n.textContent = mmss(p); if (s && document.activeElement !== s) { s.value = p; s.style.setProperty('--v', p / (st.media.len || 1) * 100 + '%'); }
    if (l) { let i = -1; st.lyrics.forEach((x, j) => { if (x.t <= p + .15) i = j; }); if (i !== lastLine || now) { lastLine = i; [...l.children].forEach((c, j) => c.classList.toggle('now', j === i)); const c = l.children[Math.max(0, i)]; if (c) l.style.transform = `translateY(${39 - (c.offsetTop - l.children[0].offsetTop) - c.offsetHeight / 2}px)`; } } }
  const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; }; if (st.call) set('dur', mmss((Date.now() - st.call.since) / 1000)); if (st.timer) { { const e = document.getElementById('clock'), v = mmss(left(st.timer)); if (e && e.textContent !== v) e.replaceChildren(...digits(v)); }; const w = document.getElementById('twall'); if (w) [...w.querySelectorAll('.blk')].forEach((b, i) => b.classList.toggle('lit', i < Math.round((1 - left(st.timer) / st.timer.total) * 24))); }
}
boot(() => {
  watch(['cfg'], inkIn); watch(['sound'], () => { if (st.sound) pillHum.hear(st.sound); });
  watch(['media', 'call', 'timer', 'weather', 'cfg', 'recording', 'messages'], drawPill); watch(['peek', 'call'], drawPeek); watch(['front', 'cfg', 'peek', 'call', 'timer'], tuck);
  watch(['call', 'messages'], drawTabs); watch(['call'], () => { if (!st.call && tab === 'call') pick('music'); });
  const DEP = { music: ['media', 'lyrics'], chat: ['messages'], call: ['call'], sound: ['audio'], timer: ['timer', 'cfg'], tasks: ['cfg'], clips: ['clips'], shelf: ['shelf'], quick: ['audio', 'warm', 'recording', 'cfg'] };
  watch([...new Set(Object.values(DEP).flat())], p => { if (!open || !(DEP[tab] || []).some(k => k in p)) return; const a = document.activeElement; if (a && page.contains(a) && (a.type === 'range' || a.tagName === 'TEXTAREA')) return; const keep = a && a.classList.contains('field') ? a.value : null; drawPage(); if (keep != null) { const f = page.querySelector('.field'); if (f) { f.focus(); } } });
  watch(['tab'], p => { if (p.tab && p.tab.key && Date.now() - p.tab.key < 2000) { held = Date.now() + 4000; open ? pick(p.tab.name) : show(p.tab.name); } });
  watch(['hover'], p => { if (!('hover' in p)) return; clearTimeout(closing); if (p.hover) { held = 0; closing = setTimeout(() => { if (!st.peek) show(); }, 130); } else closing = setTimeout(function f() { if (Date.now() < held || (document.activeElement && page.contains(document.activeElement) && ['TEXTAREA', 'INPUT'].includes(document.activeElement.tagName) && document.activeElement.type !== 'range' && document.hasFocus() && document.activeElement.value)) { closing = setTimeout(f, 700); return; } shut(); }, 420); });
  setInterval(() => { if (st.quiet) return; follow(); const a = document.getElementById('pt'), b = document.getElementById('pd'); if (a && st.timer) a.textContent = mmss(left(st.timer)); if (b && st.call) b.textContent = mmss((Date.now() - st.call.since) / 1000); }, 250); setInterval(drawPill, 20000); zones();
});
