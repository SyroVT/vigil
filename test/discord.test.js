// A stand-in Discord on a local socket, to prove the whole conversation: sign in, join, talk, mute, leave.
const t = require('node:test'), a = require('node:assert'), net = require('net'), fs = require('fs'), os = require('os'), path = require('path'), { once } = require('events');
const { Discord } = require('../lib/discord');
t('sign in, see the call, mute and leave', async () => {
  const p = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'st-')), 'ipc'), log = []; let sock, joined = true;
  const send = (o, op = 1) => { const b = Buffer.from(JSON.stringify(o)), h = Buffer.alloc(8); h.writeInt32LE(op, 0); h.writeInt32LE(b.length, 4); const all = Buffer.concat([h, b]); sock.write(all.subarray(0, 5)); setTimeout(() => sock.write(all.subarray(5)), 1); };
  let chain = Promise.resolve(); const q = o => { chain = chain.then(() => new Promise(r => { send(o); setTimeout(r, 4); })); };
  const srv = net.createServer(s => { sock = s; let buf = Buffer.alloc(0); s.on('data', d => { buf = Buffer.concat([buf, d]); while (buf.length >= 8 && buf.length >= 8 + buf.readInt32LE(4)) { const n = buf.readInt32LE(4), op = buf.readInt32LE(0), m = JSON.parse(buf.subarray(8, 8 + n)); buf = buf.subarray(8 + n);
    if (op === 0) { a.equal(m.client_id, '42'); q({ cmd: 'DISPATCH', evt: 'READY', data: {} }); continue; }
    log.push(m.cmd + (m.evt ? ':' + m.evt : '')); let data = {};
    if (m.cmd === 'AUTHORIZE') data = { code: 'abc' };
    if (m.cmd === 'AUTHENTICATE') { a.equal(m.args.access_token, 'tok'); data = { user: { id: '1', username: 'me' } }; }
    if (m.cmd === 'GET_SELECTED_VOICE_CHANNEL') data = joined ? { id: 'c', name: 'Lounge', voice_states: [{ nick: 'Sam', user: { id: '2', username: 'sam' }, voice_state: { self_mute: true } }] } : null;
    if (m.cmd === 'SELECT_VOICE_CHANNEL') { a.equal(m.args.channel_id, null); joined = false; }
    q({ cmd: m.cmd, nonce: m.nonce, data });
    if (m.cmd === 'SET_VOICE_SETTINGS') q({ cmd: 'DISPATCH', evt: 'VOICE_SETTINGS_UPDATE', data: m.args });
    if (m.cmd === 'SELECT_VOICE_CHANNEL') q({ cmd: 'DISPATCH', evt: 'VOICE_CHANNEL_SELECT', data: { channel_id: null } });
  } }); }).listen(p);
  await once(srv, 'listening');
  const d = new Discord({ paths: [p + 'x', p], fetch: async (u, o) => { a.equal(o.body.get('client_secret'), 's'); return { ok: true, json: async () => ({ access_token: 'tok', refresh_token: 'r' }) }; } });
  const until = f => new Promise((ok, no) => { const k = setTimeout(() => no(new Error('timed out')), 4000), h = v => { if (f(v)) { clearTimeout(k); d.off('voice', h); ok(v); } }; d.on('voice', h); });
  let w = until(v => v); d.start({ clientId: '42', secret: 's' }); let v = await w;
  a.equal(v.channel, 'Lounge'); a.equal(v.people[0].name, 'Sam'); a.ok(v.people[0].muted);
  w = until(v => v && v.people[0].talking); q({ cmd: 'DISPATCH', evt: 'SPEAKING_START', data: { user_id: '2' } }); await w;
  w = until(v => v && v.mute); d.mute(true); await w;
  w = until(v => !v); d.leave(); await w;
  a.ok(log.includes('SUBSCRIBE:SPEAKING_START')); d.stop(); srv.close(); sock.destroy();
});
