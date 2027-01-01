// Asks Google Antigravity what its agents are doing and how much of each limit is left.
// Antigravity runs a small server on this PC for its own windows, and leaves a note in ~/.gemini saying where it is and which key opens it.
// Vigil reads that note and only ever talks to 127.0.0.1. The format is Antigravity's own and undocumented, so everything here expects it to change.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), https = require('https'), { EventEmitter } = require('events');
const HOME = path.join(os.homedir(), '.gemini'), SERVICE = '/exa.language_server_pb.LanguageServerService/', MAX = 24 * 1024 * 1024;
const PRODUCTS = { antigravity: 'Antigravity', 'antigravity-ide': 'Antigravity IDE', 'antigravity-cli': 'Antigravity CLI' };
const port = p => Number.isInteger(p) && p > 0 && p < 65536 ? p : 0;
// A note left behind by a crash names a program that is gone, so the program has to be running.
const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };

function find(home = HOME, running = alive) {
  const out = []; let dirs = []; try { dirs = fs.readdirSync(home).sort(); } catch { return out; }
  for (const d of dirs) {
    if (!/^antigravity/i.test(d) || /backup/i.test(d)) continue;
    const dir = path.join(home, d, 'daemon'); let files = []; try { files = fs.readdirSync(dir).filter(f => /^hub_\d+\.json$/.test(f)); } catch { continue; }
    for (const f of files) try {
      const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
      if (!Number.isInteger(j.pid) || j.pid <= 0 || typeof j.csrfToken !== 'string' || !/^[\x21-\x7e]+$/.test(j.csrfToken) || !(port(j.httpPort) || port(j.httpsPort)) || !running(j.pid)) continue;
      // One server leaves the same note in the app's folder and the IDE's, so it is only counted once.
      if (out.some(s => s.pid === j.pid && s.key === j.csrfToken)) continue;
      out.push({ product: PRODUCTS[d.toLowerCase()] || 'Antigravity', pid: j.pid, http: port(j.httpPort), https: port(j.httpsPort), key: j.csrfToken });
    } catch {}
  }
  return out;
}
function post(secure, at, key, method, body) {
  return new Promise((ok, no) => {
    const data = JSON.stringify(body), r = (secure ? https : http).request({ host: '127.0.0.1', port: at, method: 'POST', path: SERVICE + method, timeout: 8000,
      // Antigravity signs its own certificate, and this never leaves the PC.
      ...(secure ? { rejectUnauthorized: false } : {}), headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(data), 'connect-protocol-version': '1', 'x-codeium-csrf-token': key } }, res => {
      const got = []; let n = 0; res.on('error', no);
      res.on('data', c => { n += c.length; if (n > MAX) r.destroy(new Error('Antigravity sent too much')); else got.push(c); });
      res.on('end', () => { if (res.statusCode !== 200) return no(new Error(`Antigravity answered ${res.statusCode}`)); try { ok(JSON.parse(Buffer.concat(got).toString('utf8'))); } catch { no(new Error('Antigravity sent something Vigil could not read')); } });
    });
    r.on('timeout', () => r.destroy(new Error('Antigravity took too long to answer'))); r.on('error', no); r.end(data);
  });
}
async function call(s, method, body = {}) {
  let last; for (const [secure, at] of [[false, s.http], [true, s.https]]) if (at) try { return await post(secure, at, s.key, method, body); } catch (e) { last = e; } throw last;
}

// ---- Turning its answers into the few things a widget shows. Missing pieces are left out, never guessed.
const time = v => { const n = typeof v === 'string' ? Date.parse(v) : v && v.seconds ? Number(v.seconds) * 1000 : NaN; return Number.isFinite(n) ? n : null; };
function person(j) { const u = (j && j.userStatus) || {}; return { email: typeof u.email === 'string' ? u.email : '', plan: (u.userTier && u.userTier.name) || (u.planStatus && u.planStatus.planInfo && u.planStatus.planInfo.planName) || '' }; }
// Signed out, it still answers, but with this message in place of an account.
const signedOut = j => { const u = (j && j.userStatus) || {}; return !u.email && /not logged in|not signed in/i.test((u.cascadeModelConfigData && u.cascadeModelConfigData.errorMessage) || ''); };
function limits(j) {
  const out = []; const groups = ((j && j.response) || j || {}).groups;
  for (const g of Array.isArray(groups) ? groups : []) for (const b of Array.isArray(g.buckets) ? g.buckets : []) {
    const f = b.remainingFraction ?? (b.remaining && b.remaining.remainingFraction), resets = time(b.resetTime);
    // Its format leaves zeros out, so a limit with a reset time but no number is used up.
    const left = Number.isFinite(f) ? Math.max(0, Math.min(1, f)) : f == null && resets ? 0 : null;
    if (left != null) out.push({ group: String(g.displayName || 'Models'), name: /5h|five/i.test(`${b.window} ${b.bucketId}`) ? '5 hours' : /week/i.test(`${b.window} ${b.bucketId}`) ? 'Week' : String(b.displayName || 'Limit'), left, resets });
  }
  return out;
}
const folder = w => { try { return decodeURIComponent(String(w[0].workspaceFolderAbsoluteUri).replace(/\/+$/, '').split('/').pop()); } catch { return ''; } };
// Antigravity sometimes forgets to clear "running" after a crash, so an agent that has not moved for half an hour is not counted.
function chats(j, now = Date.now()) {
  return Object.entries((j && j.trajectorySummaries) || {}).map(([id, c]) => { const at = time(c.lastModifiedTime) || time(c.createdTime) || 0; return { id, title: String(c.summary || 'New conversation').slice(0, 200), folder: folder(c.workspaces || []), at, running: /RUNNING$/.test(c.status || '') && now - at < 30 * 60000 }; })
    .sort((a, b) => b.running - a.running || b.at - a.at);
}
// The app and the IDE can be signed in to different accounts. Each account gets its own block, whichever window it came from.
function join(list) {
  const by = new Map();
  for (const a of list) {
    const k = a.email.toLowerCase() || a.product, had = by.get(k); if (!had) { by.set(k, { ...a, key: k, products: [a.product] }); continue; }
    if (!had.products.includes(a.product)) had.products.push(a.product); if (!had.limits.length) { had.limits = a.limits; had.none = had.none && a.none; }
    had.chats = [...new Map([...had.chats, ...a.chats].map(c => [c.id, c])).values()].sort((x, y) => y.running - x.running || y.at - x.at);
  }
  return [...by.values()].map(({ product, chats: c, ...a }) => ({ ...a, running: c.filter(x => x.running).length, chats: c.slice(0, 6) }));
}

/* Looks every 20 seconds while something shows it. Limits are asked for every two minutes, because Antigravity has to ask Google for those. */
class Antigravity extends EventEmitter {
  constructor(o = {}) { super(); this.home = o.home || HOME; this.alive = o.alive || alive; this.quota = new Map(); this.was = new Map(); this.accounts = []; this.on_ = false; }
  watch(on) { if (on === this.on_) return; this.on_ = on; clearInterval(this.t); if (on) { this.look(); this.t = setInterval(() => this.look(), 20000); } else this.was.clear(); }
  async one(s) {
    const id = `${s.pid}|${s.key}`, meta = { metadata: { ideName: 'antigravity', extensionName: 'antigravity', locale: 'en' } }, told = await call(s, 'GetUserStatus', meta), who = person(told); if (signedOut(told)) { this.quota.delete(id); return { out: true }; }
    let q = this.quota.get(id); if (!q || Date.now() - q.at > 120000) { q = await call(s, 'RetrieveUserQuotaSummary').then(limits).then(list => ({ at: Date.now(), list, none: !list.length }), () => ({ at: Date.now(), list: q ? q.list : [], none: false })); this.quota.set(id, q); }
    let list = [], note = ''; try { list = chats(await call(s, 'GetAllCascadeTrajectories', meta)); } catch (e) { note = e.message; }
    return { product: s.product, ...who, limits: q.list, none: q.none, chats: list, note };
  }
  async look() {
    if (this.busy) return; this.busy = true;
    try {
      const found = find(this.home, this.alive), got = await Promise.allSettled(found.map(s => this.one(s))), done = got.filter(x => x.status === 'fulfilled').map(x => x.value), good = done.filter(a => !a.out), bad = got.find(x => x.status === 'rejected');
      const ids = new Set(found.map(s => `${s.pid}|${s.key}`)); for (const k of this.quota.keys()) if (!ids.has(k)) this.quota.delete(k);
      if (!this.on_) return;
      if (good.length) this.accounts = join(good); else if (done.length) this.accounts = [];
      const all = new Map(good.flatMap(a => a.chats).map(c => [c.id, c]));
      for (const c of all.values()) { if (this.was.get(c.id) && !c.running) this.emit('stopped', c); this.was.set(c.id, c.running); }
      this.emit('state', { state: good.length ? 'on' : bad ? 'error' : done.length ? 'out' : 'closed', note: good.length ? good.map(a => a.note).find(Boolean) || '' : bad ? bad.reason.message : '', accounts: this.accounts });
    } finally { this.busy = false; }
  }
}
module.exports = { Antigravity, find, call, person, signedOut, limits, chats, join };
