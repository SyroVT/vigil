'use strict';
const { app, BrowserWindow, screen, ipcMain, globalShortcut, Tray, Menu, nativeImage, clipboard, ClipboardItem, shell, dialog, safeStorage, session, desktopCapturer } = require('electron');
const fs = require('fs'), path = require('path'), os = require('os');
const L = require('./lib/logic'), web = require('./lib/web'), { Bridge } = require('./lib/bridge'), { Discord } = require('./lib/discord');
const DEMO = process.argv.includes('--demo') || process.platform !== 'win32', WIN = process.platform === 'win32';
// All of Vigil's windows are its own pages, so they can share one process instead of taking one each.
app.commandLine.appendSwitch('process-per-site'); app.commandLine.appendSwitch('disable-features', 'SpareRendererForSitePerProcess');
if (process.env.VIGIL_DATA) app.setPath('userData', process.env.VIGIL_DATA);
if (!app.requestSingleInstanceLock()) app.quit();
app.setAppUserModelId('za.vigil.app');
// One fault should never take the desktop down or put an error box on it. It goes in a small log instead, shown under Connections.
const faults = [];
const fault = e => { const line = `${new Date().toISOString()} ${(e && e.stack) || e}`; faults.unshift(line); faults.length = Math.min(faults.length, 20); try { fs.writeFileSync(path.join(app.getPath('userData'), 'faults.log'), faults.join('\n\n')); } catch {} };
process.on('uncaughtException', fault); process.on('unhandledRejection', fault);

// ---- What Vigil remembers. One JSON file, written safely.
const file = () => path.join(app.getPath('userData'), 'vigil.json');
const defaults = () => ({
  welcomed: true, look: 'omen', photo: null, fx: true, glass: 'smoked', eyes: 'inked', font: 'standard', units: 24,
  taskbar: true, pinned: false, me: { name: os.userInfo().username || 'You', line: 'Watching everything', picture: null }, islandTuck: true, dockShow: 'near', guides: true, sound: { style: 'wave', at: 'bottom', size: 'mid', color: null, pill: true }, login: true, winkey: true, browserMusic: false, peeks: true, quietApps: [],
  pet: { on: true, name: 'Soot', coat: 'ink' }, city: { name: 'Johannesburg', lat: -26.2, lon: 28.04 },
  widgets: [
    { id: 'w1', type: 'profile', side: 'l', x: 48, y: 64 }, { id: 'w2', type: 'habits', side: 'l', x: 48, y: 606 }, { id: 'w3', type: 'weather', side: 'l', x: 48, y: 776 },
    { id: 'w4', type: 'clock', side: 'l', x: 388, y: 60 }, { id: 'w5', type: 'discord', side: 'l', x: 388, y: 252 }, { id: 'w6', type: 'claude', side: 'l', x: 388, y: 776 }],
  habits: [{ id: 'h1', name: 'Move' }, { id: 'h2', name: 'Study' }, { id: 'h3', name: 'Sleep by 11' }], habitLog: {},
  tasks: [], notes: '', water: { day: '', n: 0, goal: 8 }, countdown: { name: 'New year', date: `${new Date().getFullYear() + 1}-01-01` }, photos: [],
  pins: [], blocklist: ['YouTube', 'Instagram', 'TikTok', 'Reddit', 'Netflix'], focusMins: 25, breakMins: 5, discord: { clientId: '' }, board: { items: [], paper: 'plan' },
});
// Optional and never committed: your own starting settings, baked into a private build. See personal.example.json.
const personal = () => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'personal.json'), 'utf8')); } catch { return {}; } };
let S = {}, saveTimer;
const load = () => { let c = {}; try { c = JSON.parse(fs.readFileSync(file(), 'utf8')); } catch (e) { if (e.code !== 'ENOENT') try { fs.copyFileSync(file(), file() + '.damaged'); } catch {} } S = { ...defaults(), ...personal(), ...c }; S.sound = { ...defaults().sound, ...S.sound }; };
const write = () => { clearTimeout(saveTimer); saveTimer = null; fs.mkdirSync(path.dirname(file()), { recursive: true }); const t = file() + '.new'; fs.writeFileSync(t, JSON.stringify(S)); fs.renameSync(t, file()); };
const save = () => { if (!saveTimer) saveTimer = setTimeout(write, 400); };

const live = { demo: DEMO, screens: 1, media: null, lyrics: [], messages: [], call: null, audio: null, windows: [], dock: [], stats: null, clips: [], shelf: [], weather: null, front: {}, quiet: false, timer: null, status: {}, discord: { state: 'off' }, peek: null, desk: true, warm: false, edit: false, recording: false, micApps: [], friends: 0, claude: { open: false, tasks: [], news: [] } };
const wins = {};
// Each monitor has its own desktop window. A game or a full window only quiets the desktop it is on, so the other monitor carries on.
const MONITOR = { desktop: 1, island: 1, dock: 1, desktop2: 2 }, DESKS = ['desktop', 'desktop2'];
const quietOn = n => live.quiet && L.covers(live.front.at, MONITOR[n]);
function view(n, p) {
  if (!MONITOR[n]) return p; const o = { ...p };
  if ('front' in p) o.front = { ...p.front, max: !!p.front.max && L.covers(p.front.at, MONITOR[n]) };
  if ('quiet' in p && DESKS.includes(n)) o.quiet = quietOn(n);
  return o;
}
const push = p => { for (const [n, w] of Object.entries(wins)) if (w && !w.isDestroyed()) w.webContents.send('state', view(n, p)); };
const set = p => { Object.assign(live, p); push(p); };
const cfg = p => { Object.assign(S, p); save(); push({ cfg: S }); };

// ---- Windows
const bridge = DEMO ? null : new Bridge(path.join(__dirname, 'native', 'VigilBridge.exe').replace('app.asar', 'app.asar.unpacked'));
const ask = (c, a) => bridge ? bridge.ask(c, a) : Promise.resolve(null);
const hwnd = w => { const b = w.getNativeWindowHandle(); return (b.length === 8 ? b.readBigInt64LE() : b.readInt32LE()).toString(); };
const ISLAND = { w: 780, h: 500 }, DOCK = { h: 330 };
function open(name, o, page = name) {
  const w = new BrowserWindow({ show: false, frame: false, backgroundColor: '#00000000', ...o, webPreferences: { preload: path.join(__dirname, 'preload.js'), sandbox: true, contextIsolation: true, spellcheck: false, backgroundThrottling: name !== 'island' } });
  w.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', e => e.preventDefault());
  w.loadFile(path.join(__dirname, 'ui', `${page}.html`)); wins[name] = w; return w;
}
// The main Windows monitor is monitor 1. Monitor 2 is the next one from the left.
const second = () => { const m = screen.getPrimaryDisplay().id; return screen.getAllDisplays().filter(d => d.id !== m).sort((a, b) => a.bounds.x - b.bounds.x || a.bounds.y - b.bounds.y)[0] || null; };
const real = b => { const r = WIN ? screen.dipToScreenRect(null, b) : b; return [r.x, r.y, r.x + r.width, r.y + r.height]; };
const DESK = { focusable: false, thickFrame: false, roundedCorners: false, hasShadow: false, skipTaskbar: true, resizable: false, movable: false, enableLargerThanScreen: true, backgroundColor: '#101018' };
const showDesk = n => { if (live.desk && !quietOn(n)) wins[n].showInactive(); pin(); };
function monitors() {
  const d = second(), had = wins.desktop2;
  if (d && !had) { const w = open('desktop2', { ...DESK, ...d.bounds }, 'desktop'); w.once('ready-to-show', () => { if (wins.desktop2 === w) showDesk('desktop2'); }); }
  if (!d && had) { delete wins.desktop2; had.destroy(); }
  if (d) wins.desktop2.setBounds(d.bounds);
  if (live.screens !== (d ? 2 : 1)) set({ screens: d ? 2 : 1 });
}
function layout() {
  monitors();
  const b = screen.getPrimaryDisplay().bounds;
  if (wins.desktop) { wins.desktop.setBounds(b); pin(); }
  if (wins.island) wins.island.setBounds({ x: b.x + Math.round((b.width - ISLAND.w) / 2), y: b.y, width: ISLAND.w, height: ISLAND.h });
  const a = screen.getPrimaryDisplay().workArea, floor = S.taskbar && live.desk ? b.y + b.height : a.y + a.height;
  if (wins.dock) wins.dock.setBounds({ x: b.x, y: floor - DOCK.h, width: b.width, height: DOCK.h });
  // Where the dock and the top bar sit, in real pixels, so the helper can tell when an app is over them.
  const box = (w, h, y) => { const q = { x: b.x + Math.round((b.width - w) / 2), y, width: w, height: h }, r = WIN ? screen.dipToScreenRect(null, q) : q; return [r.x, r.y, r.x + r.width, r.y + r.height]; };
  ask('boxes', { dock: box(Math.min(940, b.width), 78, floor - 78), top: box(260, 40, b.y) }).catch(() => {});
}
// Listening costs little, but there is no point when nothing shows it.
const hear = () => ask('sound.watch', { on: live.desk && !live.quiet && (S.sound.at !== 'off' || S.sound.pill || S.widgets.some(w => w.type === 'hum') || !!(wins.studio && !wins.studio.isDestroyed())) }).catch(() => {});
const pin = () => { if (!WIN) return; for (const n of DESKS) { const d = n === 'desktop' ? screen.getPrimaryDisplay() : second(); if (wins[n] && d) ask('pin', { hwnd: hwnd(wins[n]), box: real(d.bounds) }).catch(() => {}); } };
function start() {
  const over = { transparent: true, hasShadow: false, resizable: false, maximizable: false, minimizable: false, skipTaskbar: true, alwaysOnTop: true };
  open('desktop', DESK);
  open('island', over); open('dock', { ...over, focusable: false });
  open('start', { ...over, focusable: true }); wins.start.setAlwaysOnTop(true, 'pop-up-menu'); wins.start.on('blur', () => { shutAt = Date.now(); wins.start.hide(); });
  layout(); system(); hear(); fitWall();
  for (const n of ['island', 'dock']) { wins[n].setAlwaysOnTop(true, 'pop-up-menu'); wins[n].setIgnoreMouseEvents(true); }
  wins.desktop.once('ready-to-show', () => showDesk('desktop'));
  for (const n of ['island', 'dock']) wins[n].once('ready-to-show', () => { if (live.desk || n === 'island') wins[n].showInactive(); });
  for (const e of ['display-metrics-changed', 'display-added', 'display-removed']) screen.on(e, () => { layout(); fitWall(); });
  if (!S.welcomed) studio('welcome');
  if (S.taskbar) ask('taskbar', { hide: true }).catch(() => {});
}
// Vigil's own Start: apps, files and power, over the dock.
let shutAt = 0;
function startMenu() {
  if (live.quiet || !live.desk) return;
  const w = wins.start; if (!w) return; if (w.isVisible()) return w.hide(); if (Date.now() - shutAt < 250) return;
  const b = screen.getPrimaryDisplay().bounds; w.setBounds({ x: b.x + Math.round((b.width - 780) / 2), y: b.y + Math.max(0, b.height - 96 - 740), width: 780, height: 740 });
  w.webContents.send('state', { opened: Date.now() }); w.show(); w.focus(); if (WIN) ask('window.show', { hwnd: hwnd(w) }).catch(() => {});
}
const system = () => {
  ask('winkey', { on: S.winkey && live.desk }).catch(() => {}); ask('browsers', { on: S.browserMusic }).catch(() => {});
  if (WIN && app.isPackaged) app.setLoginItemSettings({ openAtLogin: !!S.login });
};
function studio(page = 'looks') {
  if (wins.studio && !wins.studio.isDestroyed()) { wins.studio.show(); wins.studio.focus(); wins.studio.webContents.send('state', { page }); return; }
  const b = screen.getPrimaryDisplay().workArea, w = Math.min(1180, b.width - 80), h = Math.min(800, b.height - 60);
  live.page = page;
  open('studio', { width: w, height: h, x: b.x + Math.round((b.width - w) / 2), y: b.y + Math.round((b.height - h) / 2), minWidth: 820, minHeight: 560, title: 'Vigil', titleBarStyle: 'hidden', titleBarOverlay: WIN ? { color: '#00000000', symbolColor: '#ffffff', height: 40 } : false, icon: path.join(__dirname, 'assets', 'icon.png'), backgroundColor: '#15151c' })
    .once('ready-to-show', () => wins.studio.show());
  wins.studio.on('closed', () => { wins.studio = null; });
}

/* The top bar and dock are see-through windows, so clicks must fall through the empty parts.
   Electron can do this with a global mouse hook, but a hook sits in the path of every mouse movement, games included.
   Checking the pointer a few times a second costs nothing and stops completely while a game is full screen. */
const zones = { island: [], dock: [] }, inside = { island: false, dock: false };
function pointer() {
  if (live.quiet) return;
  const p = screen.getCursorScreenPoint();
  for (const n of ['island', 'dock']) {
    const w = wins[n]; if (!w || w.isDestroyed() || !w.isVisible()) continue;
    const b = w.getBounds(), x = p.x - b.x, y = p.y - b.y;
    const hit = zones[n].some(z => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h);
    if (hit !== inside[n]) { inside[n] = hit; w.setIgnoreMouseEvents(!hit); w.webContents.send('state', { hover: hit }); }
  }
}
function heard(v) { for (const n of [...DESKS, 'island', 'studio']) { const w = wins[n]; if (w && !w.isDestroyed() && w.isVisible() && !(DESKS.includes(n) && live.front.max && L.covers(live.front.at, MONITOR[n]))) w.webContents.send('state', { sound: v }); } }
let quietAt = null;
function quiet(on) {
  const at = on ? live.front.at : null; if (on === live.quiet && at === quietAt) return; quietAt = at; set({ quiet: on }); hear();
  for (const n of ['island', 'dock', ...DESKS]) { const w = wins[n]; if (!w) continue; if (DESKS.includes(n) ? quietOn(n) : on) w.hide(); else if ((n === 'island' || live.desk) && !w.isVisible()) w.showInactive(); }
  pin(); if (!on) for (const n of ['island', 'dock']) wins[n].setAlwaysOnTop(true, 'pop-up-menu');
}

// ---- Music and its words
let song = '';
function onMedia(m) {
  set({ media: m }); const k = m ? `${m.title}|${m.artist}` : '';
  if (k === song) return; song = k; set({ lyrics: [] });
  if (m && m.title && !DEMO) web.lyrics(m).then(l => { if (song === k) set({ lyrics: l }); });
}

// ---- Messages and calls
let raw = [], seen = null, hist = [], gone = new Set(), friendIds = new Set(), claudeNews = [], tasks = [], voice = null, callKey = '';
function onNotifications(list) {
  raw = list.map(L.asMessage).sort((a, b) => b.at - a.at);
  const fresh = seen ? raw.filter(m => !seen.has(m.id)) : []; seen = new Set(raw.map(m => m.id));
  // Windows forgets a pop-up once it is opened or times out, so Vigil keeps its own list until you clear it.
  for (const m of raw) {
    if (gone.has(m.id)) continue;
    if (L.isFriend(m)) { friendIds.add(m.id); continue; }
    if (/claude/i.test(`${m.appName} ${m.aumid}`)) { if (!claudeNews.some(x => x.id === m.id)) claudeNews = [m, ...claudeNews].sort((a, b) => b.at - a.at).slice(0, 10); continue; }
    if (m.app && !L.ringing([m], m.at) && !hist.some(x => x.id === m.id)) hist.push(m);
  }
  hist = hist.sort((a, b) => b.at - a.at).slice(0, 60); set({ messages: hist, friends: friendIds.size }); claude();
  const m = fresh.find(x => x.app && !L.isFriend(x) && !S.quietApps.includes(x.app) && !L.ringing([x]));
  if (m && S.peeks) peek({ kind: 'message', ...m });
  onCall();
}
const taskFile = () => path.join(app.getPath('downloads'), 'Vigil', 'claude-tasks.json');
const readTasks = () => { try { tasks = JSON.parse(fs.readFileSync(taskFile(), 'utf8')).tasks || []; } catch { if (!DEMO) tasks = []; } claude(); };
function claude() {
  const now = Date.now(), open = live.windows.some(w => /claude/i.test(`${w.exe} ${w.aumid}`));
  const next = tasks.map(t => ({ name: t.name, next: t.paused ? null : t.cron ? L.nextRun(t.cron, now) : Date.parse(t.at) > now ? Date.parse(t.at) : 0 })).filter(t => t.next !== 0).sort((a, b) => (a.next || 9e15) - (b.next || 9e15));
  const v = { open, tasks: next, news: claudeNews }; if (JSON.stringify(v) !== JSON.stringify(live.claude)) set({ claude: v });
}
const readChat = f => { const k = L.chatApp(`${f.exe}`); if (k && hist.some(m => m.app === k.key && !m.read)) { hist = hist.map(m => m.app === k.key ? { ...m, read: true } : m); set({ messages: hist }); } };
let peekTimer;
function peek(p, ms = 6000) { clearTimeout(peekTimer); set({ peek: { ...p, key: Date.now() } }); peekTimer = setTimeout(() => set({ peek: null }), ms); }
function onCall() {
  const c = L.currentCall({ discord: voice, mic: live.micApps, msgs: raw, micMuted: live.audio && live.audio.micMuted });
  if (JSON.stringify(c) === JSON.stringify(live.call)) return;
  const k = c ? `${c.app}|${c.state}` : ''; const started = c && k !== callKey; callKey = k;
  set({ call: c }); if (started) peek({ kind: 'call' }, c.state === 'ringing' ? 30000 : 5000);
}
const HANG = ['End call', 'Leave call', 'Hang up', 'End', 'Leave'], ANSWER = ['Accept', 'Answer', 'Accept call', 'Join'], DECLINE = ['Decline', 'Reject', 'Decline call'];
async function press(names) { const r = await ask('press', { app: 'WhatsApp', names }); if (!r) { shell.openExternal('whatsapp:'); throw new Error('Could not find that button, so WhatsApp has been opened for you.'); } return r; }

const discord = new Discord();
discord.on('status', s => set({ discord: s })); discord.on('voice', v => { voice = v; onCall(); });
const secrets = () => path.join(app.getPath('userData'), 'discord.key');
const keep = o => { if (!safeStorage.isEncryptionAvailable()) throw new Error('Windows could not encrypt the Discord secret, so it was not saved.'); fs.writeFileSync(secrets(), safeStorage.encryptString(JSON.stringify(o))); };
const kept = () => { try { return JSON.parse(safeStorage.decryptString(fs.readFileSync(secrets()))); } catch { return null; } };
discord.on('refresh', refresh => { const k = kept(); if (k) try { keep({ ...k, refresh }); } catch {} });
const discordOn = () => { const k = kept(); if (k && S.discord.clientId) discord.start({ clientId: S.discord.clientId, ...k }); };

// ---- Timer, focus, clipboard, weather
let tick;
function timer(a, mins) {
  const t = live.timer; clearInterval(tick);
  const go = (mode, secs) => { set({ timer: { mode, total: secs, left: secs, ends: Date.now() + secs * 1000, running: true } }); };
  if (a === 'start') go('focus', (mins || S.focusMins) * 60);
  else if (a === 'plain') go('timer', mins * 60);
  else if (a === 'pause' && t) set({ timer: { ...t, running: false, left: Math.max(0, (t.ends - Date.now()) / 1000) } });
  else if (a === 'resume' && t) set({ timer: { ...t, running: true, ends: Date.now() + t.left * 1000 } });
  else if (a === 'stop') return set({ timer: null });
  tick = setInterval(() => {
    const n = live.timer; if (!n || !n.running || Date.now() < n.ends) return;
    if (n.mode === 'focus') { go('break', S.breakMins * 60); peek({ kind: 'note', icon: 'coffee', title: 'Focus done', text: `Take ${S.breakMins} minutes.` }, 9000); }
    else { clearInterval(tick); set({ timer: null }); peek({ kind: 'note', icon: 'timer', title: n.mode === 'break' ? 'Break over' : 'Time is up', text: n.mode === 'break' ? 'Start another round when you are ready.' : '' }, 9000); }
  }, 500);
}
let nudged = 0;
function onFront(f) {
  const b = second(); f.at = f.monitor ? L.monitorAt(f.monitor, [real(screen.getPrimaryDisplay().bounds), b && real(b.bounds)]) : 0; set({ front: f }); quiet(!!f.full); readChat(f);
  const t = live.timer;
  if (t && t.mode === 'focus' && t.running && !f.mine && !f.shell) {
    const hit = L.distracting(f.title, S.blocklist);
    if (hit && Date.now() - nudged > 1500) { nudged = Date.now(); ask('window.min', { hwnd: f.hwnd }).catch(() => {}); peek({ kind: 'note', icon: 'eye-off', title: `${hit} can wait`, text: `${S.pet.name} put it away until your break.` }, 5000); }
  }
}
async function onClip(c) {
  if (c.secret) return;
  const text = await clipboard.readText().catch(() => '') || ''; let it = null, img = nativeImage.createEmpty();
  if (!text.trim()) for (const i of await clipboard.read().catch(() => [])) { const t = i.types.find(x => x.startsWith('image/')); if (t) { img = nativeImage.createFromBuffer(Buffer.from(await (await i.getType(t)).arrayBuffer())); break; } }
  if (text.trim()) it = { kind: 'text', text: text.slice(0, 20000) }; else if (!img.isEmpty()) it = { kind: 'image', src: img.resize({ height: 160 }).toDataURL(), full: img.toDataURL() };
  if (!it) return;
  set({ clips: [{ id: c.seq, ...it }, ...live.clips.filter(x => x.kind !== it.kind || (x.text || x.full) !== (it.text || it.full))].slice(0, 24) });
}
const refreshWeather = () => { if (!DEMO && S.city) web.weather(S.city).then(w => set({ weather: w })).catch(() => {}); };
const redock = () => set({ dock: L.dockItems(S.pins, live.windows) });
const iconCache = new Map(); let appList;
let blank; const blankPage = size => blank || (blank = (async () => { const f = path.join(app.getPath('userData'), 'nothing.vigilnone'); fs.writeFileSync(f, ''); return ask('icon', { path: f, size }); })().catch(() => null));

// ---- Everything the screens can ask for
// First run: start with the apps already pinned to the Windows taskbar.
async function takePins() {
  const gone = f => /^[a-z]:\\/i.test(f || '') && !fs.existsSync(f); if (WIN && S.pins.some(p => gone(p.id) || gone(p.exe))) { cfg({ pins: S.pins.filter(p => !gone(p.id) && !gone(p.exe)) }); redock(); }
  if (!WIN || S.pinned || S.pins.length) return;
  const dir = path.join(app.getPath('appData'), 'Microsoft', 'Internet Explorer', 'Quick Launch', 'User Pinned', 'TaskBar'), pins = [];
  let files = []; try { files = fs.readdirSync(dir).filter(f => f.endsWith('.lnk')); } catch {}
  const list = await actions.apps().catch(() => []) || [], byName = n => list.find(a => a.name.toLowerCase() === n.toLowerCase());
  for (const f of files) { try { const l = shell.readShortcutLink(path.join(dir, f)), name = path.basename(f, '.lnk'), hit = byName(name); if (hit) pins.push({ id: hit.id, exe: l.target || null, name }); else if (l.target) pins.push({ id: l.target, exe: l.target, name }); } catch {} }
  for (let i = pins.length; i--;) if (/^[a-z]:\\/i.test(pins[i].id) && !fs.existsSync(pins[i].id)) pins.splice(i, 1);
  for (const n of ['File Explorer', 'Discord', 'WhatsApp', 'Spotify', 'Steam']) if (pins.length < 9 && !pins.some(p => p.name.toLowerCase() === n.toLowerCase())) { const a = byName(n); if (a) pins.push({ id: a.id, exe: null, name: n }); }
  cfg({ pins: pins.slice(0, 10), pinned: true }); redock();
}
// A picture takes memory by its size in pixels, not by its size on disk: an 8K wallpaper costs 130 MB to show on any screen.
function shrink(from, to, w, h) {
  if (!/\.(jpe?g|png)$/i.test(from)) return false; const i = nativeImage.createFromPath(from), s = i.getSize(), k = Math.max(w / s.width, h / s.height); if (i.isEmpty() || k > .87) return false;
  const o = i.resize({ width: Math.round(s.width * k), height: Math.round(s.height * k), quality: 'best' }); fs.writeFileSync(to, /png$/i.test(to) ? o.toPNG() : o.toJPEG(93)); return true;
}
function fitWall() {
  const p = S.photo; if (!p || !/\.(jpe?g|png)$/i.test(p)) return set({ wall: null });
  try {
    const on = [screen.getPrimaryDisplay(), second()].filter(Boolean), w = Math.max(...on.map(d => Math.round(d.bounds.width * d.scaleFactor))), h = Math.max(...on.map(d => Math.round(d.bounds.height * d.scaleFactor))), dir = path.join(app.getPath('userData'), 'wall'), t = fs.statSync(p);
    const to = path.join(dir, require('crypto').createHash('sha1').update([p, t.mtimeMs, t.size, w, h].join('|')).digest('hex').slice(0, 16) + '.jpg'); if (live.wall === to) return;
    if (!fs.existsSync(to)) { fs.mkdirSync(dir, { recursive: true }); for (const f of fs.readdirSync(dir)) fs.rmSync(path.join(dir, f), { force: true }); if (!shrink(p, to, w, h)) return set({ wall: null }); }
    set({ wall: to });
  } catch (e) { fault(e); set({ wall: null }); }
}
// Vigil keeps its own copy, so moving or deleting the original never empties the card.
const wear = async (which, ext, put) => { const dir = path.join(app.getPath('userData'), 'me'), p = path.join(dir, `${which}-${Date.now()}.${ext}`); await fs.promises.mkdir(dir, { recursive: true }); await put(p); shrink(p, p, 1100, 1100); cfg({ me: { ...S.me, [which]: p, ...(which === 'picture' ? { px: 50, py: 50, zoom: 1 } : {}) } }); for (const f of await fs.promises.readdir(dir)) if (f.startsWith(which + '-') && f !== path.basename(p)) fs.promises.unlink(path.join(dir, f)).catch(() => {}); return true; };
const PIC = /\.(jpe?g|png|webp|gif|avif)$/i, wearFile = (which, from) => PIC.test(from) && wear(which, path.extname(from).slice(1).toLowerCase(), to => fs.promises.copyFile(from, to));
const pickMe = async which => { const p = (await pickImages(false))[0]; if (p) await wearFile(which === 'banner' ? 'banner' : 'picture', p); };
const pasteMe = async () => { for (const i of await clipboard.read().catch(() => [])) { const t = i.types.find(x => x.startsWith('image/')); if (!t) continue; const img = nativeImage.createFromBuffer(Buffer.from(await (await i.getType(t)).arrayBuffer())); if (!img.isEmpty()) return wear('picture', 'png', to => fs.promises.writeFile(to, img.toPNG())); } return false; };
const launch = id => /^[a-z]:\\|^\\\\/i.test(id) ? shell.openPath(id) : require('child_process').spawn('explorer.exe', [`shell:AppsFolder\\${id}`], { detached: true, stdio: 'ignore' }).unref();
const pickImages = async (many, video) => { const r = await dialog.showOpenDialog(wins.studio && !wins.studio.isDestroyed() ? wins.studio : null, { properties: ['openFile', ...(many ? ['multiSelections'] : [])], filters: [{ name: 'Pictures', extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif', ...(video ? ['mp4', 'webm'] : [])] }] }); return r.canceled ? [] : r.filePaths; };
const actions = {
  zone: (n, z) => { if (zones[n]) zones[n] = z; },
  cfg: p => { const ok = Object.keys(defaults()); cfg(Object.fromEntries(Object.entries(p).filter(([k]) => ok.includes(k)))); if ('pins' in p) redock(); if ('sound' in p || 'widgets' in p) hear(); if ('city' in p) refreshWeather(); if ('photo' in p) fitWall(); if ('taskbar' in p) { setTimeout(layout, 700); ask('taskbar', { hide: !!p.taskbar }).then(layout).catch(() => {}); trayMenu(); } if (['login', 'winkey', 'browserMusic'].some(k => k in p)) system(); },
  studio, edit: on => { set({ edit: on }); }, tab: t => { set({ tab: { name: t, key: Date.now() } }); wins.island.focus(); },
  media: (a, pos) => { if (DEMO) { if (a === 'toggle') set({ media: { ...live.media, playing: !live.media.playing, pos: live.media.pos, at: Date.now() } }); return; } return ask('media', { a, pos }); },
  volume: v => ask('volume', { v }), mute: on => ask('mute', { on }), appVolume: (a, v) => ask('app.volume', { app: a, v }), watchAudio: on => ask('audio.watch', { on }),
  callMute: () => { const c = live.call; if (!c) return; if (c.app === 'discord' && voice) return DEMO ? (voice = { ...voice, mute: !voice.mute }, onCall()) : discord.mute(!c.muted); return ask('mic', { on: !c.muted }).then(() => { set({ audio: { ...live.audio, micMuted: !c.muted } }); onCall(); }); },
  mic: on => ask('mic', { on }).then(() => set({ audio: { ...live.audio, micMuted: on } })),
  callDeafen: () => DEMO ? (voice = { ...voice, deaf: !voice.deaf }, onCall()) : discord.deafen(!live.call.deaf),
  callLeave: () => { if (DEMO) { voice = null; return onCall(); } return live.call.app === 'discord' ? discord.leave() : press(HANG); },
  callAnswer: () => press(ANSWER), callDecline: () => press(DECLINE),
  openChat: k => { const a = L.APPS.find(x => x.key === k); if (a) shell.openExternal(a.open); set({ peek: null }); },
  dismiss: id => { if (id == null) return set({ peek: null }); gone.add(id); raw = raw.filter(m => m.id !== id); hist = hist.filter(m => m.id !== id); set({ messages: hist, peek: null }); return ask('dismiss', { nid: id }); },
  discordConnect: (clientId, secret) => { if (!/^\d{15,22}$/.test(clientId)) throw new Error('The Application ID is a long number. Copy it from General Information in the Discord portal.'); if (secret) keep({ secret }); else if (!kept()) throw new Error('Add the Client Secret from the OAuth2 page.'); cfg({ discord: { clientId } }); discordOn(); },
  discordOff: () => { discord.stop(); try { fs.unlinkSync(secrets()); } catch {} set({ discord: { state: 'off' } }); },
  timer, warm: async on => { await ask('warm', { on }); set({ warm: on }); },
  brightness: v => v == null ? ask('brightness.get') : ask('brightness.set', { v }),
  habit: (id, day) => { const g = { ...S.habitLog }, l = g[day] || []; g[day] = l.includes(id) ? l.filter(x => x !== id) : [...l, id]; cfg({ habitLog: g }); },
  water: d => { const k = L.dayKey(), n = S.water.day === k ? S.water.n : 0; cfg({ water: { ...S.water, day: k, n: Math.max(0, Math.min(S.water.goal, n + d)) } }); },
  task: (a, v) => cfg({ tasks: a === 'add' ? [...S.tasks, { id: Date.now().toString(36), text: String(v).slice(0, 300), done: false }] : a === 'toggle' ? S.tasks.map(t => t.id === v ? { ...t, done: !t.done } : t) : a === 'clear' ? S.tasks.filter(t => !t.done) : S.tasks.filter(t => t.id !== v) }),
  copy: async id => { const c = live.clips.find(x => x.id === id); if (!c) return; if (c.kind === 'text') return clipboard.writeText(c.text); await clipboard.write([new ClipboardItem({ 'image/png': new Blob([nativeImage.createFromDataURL(c.full).toPNG()], { type: 'image/png' }) })]); },
  clearClips: () => set({ clips: [] }),
  shelfAdd: async ps => { const add = []; for (const p of ps) { if (live.shelf.some(s => s.path === p) || !fs.existsSync(p)) continue; const t = await nativeImage.createThumbnailFromPath(p, { width: 160, height: 160 }).catch(() => null) || await app.getFileIcon(p, { size: 'normal' }).catch(() => null); add.push({ path: p, name: path.basename(p), src: t && !t.isEmpty() ? t.toDataURL() : null }); } set({ shelf: [...live.shelf, ...add] }); },
  shelfDrop: p => set({ shelf: p ? live.shelf.filter(s => s.path !== p) : [] }), openPath: p => shell.openPath(p), reveal: p => shell.showItemInFolder(p),
  appClick: async (id, exe) => {
    const it = live.dock.find(x => x.id === id), w = it && it.wins;
    if (!w || !w.length) return launch(id);
    const at = w.findIndex(x => x.hwnd === live.front.hwnd);
    if (at >= 0 && w.length === 1) return ask('window.min', { hwnd: w[0].hwnd });
    return ask('window.show', { hwnd: w[(at + 1) % w.length].hwnd });
  },
  appClose: id => Promise.all((live.dock.find(x => x.id === id) || { wins: [] }).wins.map(w => ask('window.close', { hwnd: w.hwnd }))),
  pinApp: a => { cfg({ pins: S.pins.some(p => p.id === a.id) ? S.pins.filter(p => p.id !== a.id) : [...S.pins, { id: a.id, exe: a.exe || null, name: a.name }] }); redock(); },
  launch: id => { launch(id); }, apps: async () => appList || (appList = DEMO ? demo.apps : await ask('apps')), files: q => DEMO ? demo.files.filter(f => f.name.toLowerCase().includes(q.toLowerCase())) : ask('files', { q }),
  icon: async (id, hwnd, size = 96) => {
    if (DEMO) return null; const file = f => /^[a-z]:\\/i.test(f || ''), p = file(id) ? id : `shell:AppsFolder\\${id}`; if (iconCache.has(p)) return iconCache.get(p);
    const from = q => ask('icon', { path: q, size, hwnd }).catch(async e => { if (!file(q)) throw e; const i = await app.getFileIcon(q, { size: 'large' }); if (i.isEmpty()) throw e; return i.toDataURL(); });
    // Windows answers with a blank page when it has no icon for something. The program itself usually has one; failing that, the first letter looks better.
    const find = async () => { const i = await from(p), none = await blankPage(size); if (i !== none) return i; const exe = (S.pins.find(x => x.id === id) || {}).exe; if (!file(exe) || !fs.existsSync(exe)) return null; const j = await from(exe); return j === none ? null : j; };
    iconCache.set(p, find().catch(() => { setTimeout(() => iconCache.delete(p), 5000); return null; })); return iconCache.get(p);
  },
  places: web.places, pickPhoto: async () => (await pickImages(false, true))[0] || null, pickMe, pasteMe, dropMe: p => wearFile('picture', String(p)), changePicture: () => { actions.studio('card'); setTimeout(() => pickMe('picture').catch(fault), 450); },
  peekTaskbar: () => { ask('taskbar', { hide: false }).catch(() => {}); clearTimeout(actions.t); actions.t = setTimeout(() => { if (S.taskbar && live.desk) ask('taskbar', { hide: true }).catch(() => {}); }, 9000); }, pickPhotos: async () => { const p = await pickImages(true); if (p.length) cfg({ photos: [...S.photos, ...p].slice(-30) }); }, pickBoard: () => pickImages(true),
  settings: u => { if (/^ms-(settings|availablenetworks):/.test(u)) shell.openExternal(u); }, link: u => { if (/^https:\/\//.test(u)) shell.openExternal(u); },
  desk: on => { live.desk = on; system(); hear(); set({ desk: on }); for (const n of [...DESKS, 'dock']) if (wins[n]) on && !(DESKS.includes(n) ? quietOn(n) : live.quiet) ? wins[n].showInactive() : wins[n].hide(); if (on) pin(); if (S.taskbar) ask('taskbar', { hide: on }).catch(() => {}); setTimeout(layout, 700); trayMenu(); },
  widget: (t, on) => { if (!on) return cfg({ widgets: S.widgets.filter(w => w.type !== t) }); if (S.widgets.some(w => w.type === t)) return; const high = screen.getPrimaryDisplay().bounds.height, spot = { track: { id: 'w' + Date.now(), type: t, side: 'c', x: 0, y: high - 400 }, hum: { id: 'w' + Date.now(), type: t, side: 'c', x: 0, y: high - 540 } }[t] || defaults().widgets.find(w => w.type === t), n = S.widgets.filter(w => w.side === 'l' && w.x > 700).length; cfg({ widgets: [...S.widgets, spot || { id: 'w' + Date.now(), type: t, side: 'l', x: 736 + (n % 2) * 40, y: 72 + n * 130 }] }); },
  openFriends: () => { friendIds.forEach(i => gone.add(i)); friendIds.clear(); set({ friends: 0 }); shell.openExternal('discord://-/channels/@me'); },
  openClaude: () => { claudeNews = claudeNews.map(m => ({ ...m, read: true })); claude(); shell.openExternal('claude:'); },
  faults: () => faults.slice(0, 5),
  weight: () => {
    const all = app.getAppMetrics(), mb = f => Math.round(all.filter(f).reduce((a, p) => a + (p.memory.privateBytes || p.memory.workingSetSize), 0) / 1024), own = live.stats || {};
    return { mb: mb(() => true) + (own.mb || 0), graphics: mb(p => p.type === 'GPU'), pages: mb(p => p.type === 'Tab'), helper: own.mb || 0, cpu: Math.round((all.reduce((a, p) => a + p.cpu.percentCPUUsage, 0) + (own.load || 0)) * 10) / 10, parts: all.length + (bridge ? 1 : 0) };
  },
  openMusic: () => shell.openExternal('spotify:'), startMenu, hideStart: () => wins.start.hide(),
  power: k => { if (!WIN) return; const c = { lock: ['rundll32.exe', ['user32.dll,LockWorkStation']], sleep: ['rundll32.exe', ['powrprof.dll,SetSuspendState', '0,1,0']], restart: ['shutdown.exe', ['/r', '/t', '0']], off: ['shutdown.exe', ['/s', '/t', '0']] }[k]; if (c) require('child_process').spawn(c[0], c[1], { detached: true, stdio: 'ignore' }).unref(); },
  recorded: async buf => { const f = path.join(app.getPath('videos'), `Vigil ${L.dayKey()} ${new Date().toTimeString().slice(0, 8).replace(/:/g, '.')}.webm`); await fs.promises.writeFile(f, Buffer.from(buf)); await actions.shelfAdd([f]); peek({ kind: 'note', icon: 'video', title: 'Recording saved', text: 'It is on your shelf and in Videos.' }); },
  recording: on => set({ recording: on }), quit: () => app.quit(),
};
ipcMain.handle('do', async (e, name, args) => { try { if (!Object.hasOwn(actions, name)) throw new Error(`Unknown action ${name}`); return { ok: await actions[name](...(args || [])) }; } catch (x) { return { error: x.message }; } });
ipcMain.handle('boot', e => { const n = Object.keys(wins).find(k => wins[k] && !wins[k].isDestroyed() && wins[k].webContents === e.sender); return { ...view(n, live), cfg: S, me: MONITOR[n] || 1 }; });
ipcMain.on('drag', (e, p) => { const it = live.shelf.find(s => s.path === p); if (it) e.sender.startDrag({ file: p, icon: it.src ? nativeImage.createFromDataURL(it.src).resize({ width: 64 }) : path.join(__dirname, 'assets', 'icon.png') }); });

let tray;
function trayMenu() {
  if (!tray) return;
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open Vigil', click: () => studio() }, { label: live.desk ? 'Show the normal Windows desktop' : 'Bring Vigil back', click: () => actions.desk(!live.desk) },
    { label: 'Hide the Windows taskbar', type: 'checkbox', checked: S.taskbar, click: i => actions.cfg({ taskbar: i.checked }) }, { type: 'separator' }, { label: 'Quit Vigil', click: () => app.quit() }]));
}
const demo = DEMO ? require('./lib/demo') : null;

app.on('second-instance', () => studio());
app.on('window-all-closed', () => {});
app.on('will-quit', () => { globalShortcut.unregisterAll(); if (saveTimer) write(); discord.stop(); if (bridge) bridge.stop(); });
app.whenReady().then(() => {
  load();
  session.defaultSession.setPermissionRequestHandler((w, p, cb) => cb(p === 'media' || p === 'display-capture'));
  session.defaultSession.setDisplayMediaRequestHandler((r, cb) => desktopCapturer.getSources({ types: ['screen'] }).then(s => cb({ video: s[0], audio: WIN ? 'loopback' : undefined })));
  if (bridge) {
    bridge.on('status', s => set({ status: { ...live.status, [s.feature]: s } }));
    bridge.on('front', onFront); bridge.on('sound', heard); bridge.on('media', onMedia); bridge.on('notifications', onNotifications);
    bridge.on('mic', m => { set({ micApps: m }); onCall(); }); bridge.on('windows', w => { live.windows = w; redock(); claude(); });
    bridge.on('audio', a => { set({ audio: a }); onCall(); }); bridge.on('stats', s => set({ stats: s })); bridge.on('clip', onClip); bridge.on('winkey', startMenu);
    bridge.on('restarted', () => { pin(); layout(); hear(); system(); if (S.taskbar && live.desk) ask('taskbar', { hide: true }).catch(() => {}); if (live.warm) ask('warm', { on: true }).catch(() => {}); });
    bridge.start(); discordOn();
  } else demo.run({ S, set, live, setVoice: v => { voice = v; onCall(); }, notify: onNotifications, media: onMedia, redock, cfg, heard });
  start(); redock(); setTimeout(() => takePins().catch(() => {}), 2500); refreshWeather(); setInterval(refreshWeather, 20 * 60000); setInterval(pointer, 50); setInterval(onCall, 5000); if (DEMO) tasks = demo.tasks; readTasks(); setInterval(readTasks, 60000);
  try { tray = new Tray(path.join(__dirname, 'assets', 'tray.png')); tray.setToolTip('Vigil'); tray.on('click', () => studio()); trayMenu(); } catch {}
  globalShortcut.register('Control+Alt+Space', () => { if (!live.quiet) startMenu(); });
  globalShortcut.register('Control+Alt+S', () => studio());
  globalShortcut.register('Control+Alt+D', () => actions.desk(!live.desk));
});
module.exports = { actions, wins, live, onClip, onFront };
