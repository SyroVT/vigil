// Talks to the Discord app on this PC over its local pipe. Voice only: who is in the call, who is talking, mute, deafen, leave.
'use strict';
const net = require('net'), { EventEmitter } = require('events'), crypto = require('crypto');
const SCOPES = ['identify', 'rpc', 'rpc.voice.read', 'rpc.voice.write'];
const pipe = n => process.platform === 'win32' ? `\\\\?\\pipe\\discord-ipc-${n}` : `${process.env.XDG_RUNTIME_DIR || '/tmp'}/discord-ipc-${n}`;

class Discord extends EventEmitter {
  constructor({ fetch: f = fetch, paths } = {}) { super(); this.fetch = f; this.paths = paths || [...Array(10).keys()].map(pipe); this.waiting = new Map(); this.voice = null; this.buf = Buffer.alloc(0); }
  start(creds) { this.stop(); this.creds = creds; this.stopped = false; this.connect(); }
  stop() { this.stopped = true; clearTimeout(this.timer); if (this.sock) this.sock.destroy(); this.sock = null; this.setVoice(null); }
  status(state, note) { this.emit('status', { state, note }); }
  setVoice(v) { this.voice = v; this.emit('voice', v); }
  retry(ms = 8000) { if (!this.stopped) { clearTimeout(this.timer); this.timer = setTimeout(() => this.connect(), ms); } }

  async connect() {
    for (const p of this.paths) {
      const s = await new Promise(r => { const c = net.connect(p); c.once('connect', () => r(c)); c.once('error', () => r(null)); });
      if (this.stopped) { if (s) s.destroy(); return; }
      if (!s) continue;
      this.sock = s; this.buf = Buffer.alloc(0);
      s.on('data', d => this.read(d)); s.on('error', () => {});
      s.on('close', () => { if (this.sock !== s) return; this.sock = null; for (const w of this.waiting.values()) w.no(new Error('Discord closed')); this.waiting.clear(); this.setVoice(null); if (!this.refused) this.status('waiting', 'Waiting for Discord to open'); this.retry(); });
      this.refused = false; this.write(0, { v: 1, client_id: this.creds.clientId }); return;
    }
    this.status('waiting', 'Waiting for Discord to open'); this.retry();
  }
  write(op, o) { const b = Buffer.from(JSON.stringify(o)), h = Buffer.alloc(8); h.writeInt32LE(op, 0); h.writeInt32LE(b.length, 4); if (this.sock) this.sock.write(Buffer.concat([h, b])); }
  read(d) {
    this.buf = Buffer.concat([this.buf, d]);
    while (this.buf.length >= 8) {
      const op = this.buf.readInt32LE(0), n = this.buf.readInt32LE(4); if (this.buf.length < 8 + n) return;
      const raw = this.buf.subarray(8, 8 + n).toString(); this.buf = this.buf.subarray(8 + n);
      let m; try { m = JSON.parse(raw); } catch { continue; }
      if (op === 3) this.write(4, m);
      else if (op === 2) { this.refused = true; this.status('error', m.message || 'Discord refused the connection. Check the Application ID.'); }
      else if (op === 1) this.frame(m);
    }
  }
  frame(m) {
    if (m.nonce && this.waiting.has(m.nonce)) { const w = this.waiting.get(m.nonce); this.waiting.delete(m.nonce); return m.evt === 'ERROR' ? w.no(new Error(m.data.message)) : w.ok(m.data); }
    if (m.cmd !== 'DISPATCH') return;
    if (m.evt === 'READY') return this.login().catch(e => { this.refused = true; this.status('error', e.message); });
    this.event(m.evt, m.data).catch(() => {});
  }
  call(cmd, args = {}, evt) {
    return new Promise((ok, no) => {
      if (!this.sock) return no(new Error('Discord is not connected'));
      const nonce = crypto.randomUUID(); this.waiting.set(nonce, { ok, no }); this.write(1, { cmd, args, evt, nonce });
      if (cmd !== 'AUTHORIZE') setTimeout(() => { if (this.waiting.delete(nonce)) no(new Error('Discord did not answer')); }, 10000);
    });
  }
  async token(params) {
    const r = await this.fetch('https://discord.com/api/oauth2/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: this.creds.clientId, client_secret: this.creds.secret, ...params }) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error_description || j.error || 'Discord sign-in failed');
    this.creds.refresh = j.refresh_token; this.emit('refresh', j.refresh_token); return j.access_token;
  }
  async login() {
    let access = null;
    if (this.creds.refresh) access = await this.token({ grant_type: 'refresh_token', refresh_token: this.creds.refresh }).catch(() => null);
    if (!access) {
      this.status('asking', 'Discord is asking you to allow this. Click Authorise in Discord.');
      const { code } = await this.call('AUTHORIZE', { client_id: this.creds.clientId, scopes: SCOPES });
      access = await this.token({ grant_type: 'authorization_code', code, redirect_uri: 'http://localhost' });
    }
    const { user } = await this.call('AUTHENTICATE', { access_token: access }); this.me = user;
    this.status('on', `Signed in as ${user.global_name || user.username}`);
    this.settings = await this.call('GET_VOICE_SETTINGS').catch(() => ({}));
    await this.call('SUBSCRIBE', {}, 'VOICE_CHANNEL_SELECT'); await this.call('SUBSCRIBE', {}, 'VOICE_SETTINGS_UPDATE');
    await this.enter(await this.call('GET_SELECTED_VOICE_CHANNEL'));
  }
  async enter(ch) {
    const EV = ['VOICE_STATE_CREATE', 'VOICE_STATE_UPDATE', 'VOICE_STATE_DELETE', 'SPEAKING_START', 'SPEAKING_STOP'];
    if (this.inside && (!ch || ch.id !== this.inside)) { const old = this.inside; this.inside = null; for (const e of EV) this.call('UNSUBSCRIBE', { channel_id: old }, e).catch(() => {}); }
    if (!ch) return this.setVoice(null);
    if (this.inside === ch.id) return;
    this.inside = ch.id;
    this.setVoice({ channel: ch.name || 'Private call', people: (ch.voice_states || []).map(s => this.person(s)), since: Date.now(), mute: !!this.settings.mute, deaf: !!this.settings.deaf });
    await Promise.all(EV.map(e => this.call('SUBSCRIBE', { channel_id: ch.id }, e)));
  }
  person(s) {
    const u = s.user, v = s.voice_state || {};
    return { id: u.id, name: s.nick || u.global_name || u.username, avatar: u.avatar ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=64` : null, muted: !!(v.self_mute || v.mute), talking: false, me: !!(this.me && u.id === this.me.id) };
  }
  async event(e, d) {
    if (e === 'VOICE_CHANNEL_SELECT') return this.enter(d.channel_id ? await this.call('GET_SELECTED_VOICE_CHANNEL') : null);
    if (e === 'VOICE_SETTINGS_UPDATE') { this.settings = d; if (this.voice) this.setVoice({ ...this.voice, mute: d.mute, deaf: d.deaf }); return; }
    const v = this.voice; if (!v) return;
    let people = v.people;
    if (e === 'VOICE_STATE_CREATE' || e === 'VOICE_STATE_UPDATE') { const p = this.person(d), i = people.findIndex(x => x.id === p.id); people = i < 0 ? [...people, p] : people.map(x => x.id === p.id ? { ...p, talking: x.talking } : x); }
    else if (e === 'VOICE_STATE_DELETE') people = people.filter(x => x.id !== d.user.id);
    else if (e === 'SPEAKING_START' || e === 'SPEAKING_STOP') people = people.map(x => x.id === d.user_id ? { ...x, talking: e === 'SPEAKING_START' } : x);
    this.setVoice({ ...v, people });
  }
  mute(on) { return this.call('SET_VOICE_SETTINGS', { mute: on }); }
  deafen(on) { return this.call('SET_VOICE_SETTINGS', { deaf: on }); }
  leave() { return this.call('SELECT_VOICE_CHANNEL', { channel_id: null, force: true }); }
}
module.exports = { Discord };
