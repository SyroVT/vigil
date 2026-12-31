// Starts the native helper and speaks to it, one JSON object per line.
'use strict';
const { spawn } = require('child_process'), { EventEmitter } = require('events'), readline = require('readline');
class Bridge extends EventEmitter {
  constructor(exe) { super(); this.exe = exe; this.n = 0; this.wait = new Map(); this.falls = 0; }
  start() {
    this.p = spawn(this.exe, [String(process.pid)], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
    this.p.on('error', e => this.emit('status', { feature: 'bridge', ok: false, error: e.message }));
    this.p.stdin.on('error', () => {});
    readline.createInterface({ input: this.p.stdout }).on('line', l => {
      let m; try { m = JSON.parse(l); } catch { return; }
      if (m.t === 'reply') { const w = this.wait.get(m.id); this.wait.delete(m.id); if (w) m.error ? w.no(new Error(m.error)) : w.ok(m.data); }
      else if (m.t.startsWith('status.')) this.emit('status', m.data);
      else this.emit(m.t, m.data);
    });
    this.p.on('exit', () => {
      for (const w of this.wait.values()) w.no(new Error('The Windows helper stopped')); this.wait.clear();
      if (this.done) return;
      if (++this.falls > 5) return this.emit('status', { feature: 'bridge', ok: false, error: 'The Windows helper keeps stopping. Your antivirus may be blocking VigilBridge.exe.' });
      setTimeout(() => { this.start(); this.emit('restarted'); }, 1500);
    });
  }
  ask(c, args = {}) {
    return new Promise((ok, no) => {
      if (!this.p || !this.p.stdin.writable) return no(new Error('The Windows helper is not running'));
      const id = ++this.n; this.wait.set(id, { ok, no }); this.p.stdin.write(JSON.stringify({ id, c, ...args }) + '\n');
      setTimeout(() => { if (this.wait.delete(id)) no(new Error('Windows took too long to answer')); }, 15000);
    });
  }
  stop() { this.done = true; if (this.p) this.p.stdin.end(); }
}
module.exports = { Bridge };
