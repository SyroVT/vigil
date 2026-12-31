// Brings Vigil up to date from its GitHub releases. Compares each file with the one in the release and fetches only those that changed.
// The installer is only fetched when the release needs a newer Electron, the engine Vigil runs on.
'use strict';
const fs = require('fs'), path = require('path'), { createHash } = require('crypto');
const REPO = 'SyroVT/vigil', API = `https://api.github.com/repos/${REPO}`, RAW = `https://raw.githubusercontent.com/${REPO}`, PAGE = `https://github.com/${REPO}/releases/latest`, SETUP = 'Vigil-Setup.exe';

const parts = v => { const [, n, pre] = /^v?([\d.]+)(?:-(.+))?$/.exec(v) || [, '0']; return [n.split('.').map(Number), pre ? pre.split('.') : null]; };
// Above zero when a is newer than b. A test build such as 1.5.0-test.3 comes before 1.5.0.
function compare(a, b) {
  const [n, p] = parts(a), [m, q] = parts(b);
  for (let i = 0; i < 3; i++) if ((n[i] || 0) !== (m[i] || 0)) return (n[i] || 0) - (m[i] || 0);
  if (!p || !q) return (p ? 0 : 1) - (q ? 0 : 1);
  for (let i = 0; i < Math.max(p.length, q.length); i++) { if (p[i] === q[i]) continue; if (p[i] == null) return -1; if (q[i] == null) return 1; const x = +p[i] - +q[i]; return isNaN(x) ? (p[i] < q[i] ? -1 : 1) : x; }
  return 0;
}
// The name git gives a file's contents, so a file on this PC can be checked against the release without fetching it.
const gitHash = b => createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');
// `ships` in package.json lists what goes on the PC. The helper's C# source stays behind.
const shipped = (ships, p) => !p.endsWith('.cs') && ships.some(s => p === s || p.startsWith(s + '/'));
// GitHub writes notes as "* Title by @name in https://…". Only the titles are worth showing.
const notes = body => String(body || '').split(/\r?\n/).map(l => (/^\s*[*-]\s+(.+?)(?:\s+by @\S+ in https:\S+)?\s*$/.exec(l) || [])[1]).filter(l => l && !/^\*\*|made their first contribution/.test(l)).slice(0, 12);

function local(root, ships) {
  const out = new Map(), walk = rel => {
    const full = path.join(root, rel); let s; try { s = fs.statSync(full); } catch { return; }
    if (s.isDirectory()) for (const f of fs.readdirSync(full)) walk(`${rel}/${f}`); else out.set(rel, gitHash(fs.readFileSync(full)));
  };
  ships.forEach(walk); return out;
}

class Updater {
  // root: the folder Vigil's own files are in. electron: the version running now. temp: where an installer can go.
  constructor({ root, electron, temp, fetch: f = fetch, changed = () => {} }) {
    Object.assign(this, { root, electron, temp, fetch: f, changed, side: path.join(root, '..', 'vigil-update') });
    this.pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')); this.state = { state: 'idle', have: this.pkg.version };
  }
  set(p) { this.state = { ...this.state, ...p }; this.changed(this.state); return this.state; }
  async get(url, ms = 30000) {
    let r; try { r = await this.fetch(url, { headers: { 'user-agent': 'Vigil', accept: url.startsWith(API) ? 'application/vnd.github+json' : '*/*' }, signal: AbortSignal.timeout(ms) }); } catch { throw new Error('Could not reach GitHub. Check the internet and try again.'); }
    if (r.ok) return r;
    throw Object.assign(new Error(r.status === 403 || r.status === 429 ? 'GitHub is busy. Try again in an hour.' : `GitHub answered with an error (${r.status}).`), { status: r.status });
  }
  raw(p) { return `${RAW}/${encodeURIComponent(this.plan.tag)}/${p.split('/').map(encodeURIComponent).join('/')}`; }
  async file(p, sha) { const b = Buffer.from(await (await this.get(this.raw(p), 120000)).arrayBuffer()); if (gitHash(b) !== sha) throw new Error(`${p} did not arrive whole. Nothing was changed.`); return b; }

  async check() {
    if (['checking', 'working'].includes(this.state.state)) return this.state;
    this.set({ state: 'checking', error: null });
    try {
      let rel; try { rel = await (await this.get(`${API}/releases/latest`)).json(); } catch (e) { if (e.status !== 404) throw e; }
      if (!rel || compare(rel.tag_name, this.pkg.version) <= 0) { this.plan = null; return this.set({ state: 'current', at: Date.now(), version: null }); }
      this.plan = { tag: rel.tag_name };
      const { tree, truncated } = await (await this.get(`${API}/git/trees/${encodeURIComponent(rel.tag_name)}?recursive=1`)).json(); if (truncated) throw new Error('The list of files from GitHub was cut short.');
      const blobs = new Map(tree.filter(t => t.type === 'blob' && t.mode !== '120000').map(t => [t.path, t])), read = async p => { if (!blobs.has(p)) throw new Error(`The new version has no ${p}.`); return JSON.parse(await this.file(p, blobs.get(p).sha)); };
      const [pkg, lock] = await Promise.all([read('package.json'), read('package-lock.json')]);
      const full = lock.packages['node_modules/electron'].version !== this.electron, setup = rel.assets.find(a => a.name === SETUP);
      if (full) Object.assign(this.plan, { full, setup, bytes: setup ? setup.size : 0, files: 0 });
      else {
        const want = [...blobs.values()].filter(t => shipped(pkg.ships, t.path)), here = local(this.root, [...new Set([...pkg.ships, ...(this.pkg.ships || [])])]), names = new Set(want.map(t => t.path));
        const fresh = want.filter(t => here.get(t.path) !== t.sha), gone = [...here.keys()].filter(p => !names.has(p));
        Object.assign(this.plan, { fresh, gone, files: fresh.length + gone.length, bytes: fresh.reduce((a, t) => a + t.size, 0) });
      }
      return this.set({ state: 'ready', at: Date.now(), version: rel.tag_name.replace(/^v/, ''), notes: notes(rel.body), full, files: this.plan.files, bytes: this.plan.bytes });
    } catch (e) { this.plan = null; return this.set({ state: 'error', error: e.message }); }
  }

  // Resolves to 'restart', or to { setup } with the installer to run.
  async install() {
    if (this.state.state !== 'ready' || !this.plan) throw new Error('There is no update to put in yet.');
    this.set({ state: 'working', done: 0 });
    try { const r = this.plan.full ? await this.whole() : await this.changedOnly(); return r; } catch (e) { this.plan = null; this.set({ state: 'error', error: e.message }); throw e; }
  }
  async changedOnly() {
    const { fresh, gone } = this.plan, next = path.join(this.side, 'new'), old = path.join(this.side, 'old'), queue = [...fresh]; let done = 0;
    try { fs.rmSync(this.side, { recursive: true, force: true }); fs.mkdirSync(next, { recursive: true }); } catch { throw new Error('Vigil could not write to its own folder. Use the installer instead.'); }
    const worker = async () => { for (let t; (t = queue.shift());) { const to = path.join(next, t.path); const b = await this.file(t.path, t.sha); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, b); this.set({ done: done += b.length }); } };
    await Promise.all(Array.from({ length: 6 }, worker));
    // Everything has arrived and been checked. Swap by renaming, which Windows allows even for a program that is running, and undo it all if one step fails.
    const undo = [], move = (a, b) => { fs.mkdirSync(path.dirname(b), { recursive: true }); fs.renameSync(a, b); undo.push([b, a]); };
    try {
      for (const p of [...fresh.map(t => t.path), ...gone]) if (fs.existsSync(path.join(this.root, p))) move(path.join(this.root, p), path.join(old, p));
      for (const t of fresh) move(path.join(next, t.path), path.join(this.root, t.path));
    } catch (e) { for (const [a, b] of undo.reverse()) fs.renameSync(a, b); throw new Error(`A file was in use, so nothing was changed. Try again. (${e.code || e.message})`); }
    return 'restart';
  }
  async whole() {
    const a = this.plan.setup, want = a && /^sha256:([0-9a-f]{64})$/.exec(a.digest || ''); if (!want) throw new Error('This update needs the full installer. Get it from the download page.');
    const r = await this.get(a.browser_download_url, 30 * 60000), to = path.join(this.temp, SETUP), hash = createHash('sha256'), out = fs.createWriteStream(to); let done = 0, told = 0;
    await require('stream/promises').pipeline(r.body, async function* (src) { for await (const c of src) { hash.update(c); done += c.length; if (done - told > 1e6) { told = done; this.set({ done }); } yield c; } }.bind(this), out);
    if (hash.digest('hex') !== want[1]) { fs.rmSync(to, { force: true }); throw new Error('The installer did not arrive whole. Nothing was changed.'); }
    return { setup: to };
  }
  // The files the last update replaced. The old helper may still be closing, in which case they go next time.
  tidy() { try { fs.rmSync(this.side, { recursive: true, force: true }); } catch {} }
}
module.exports = { Updater, compare, gitHash, shipped, notes, PAGE };
