// A stand-in Twitch: sign in with a code, listen, get moved to another server, lose the line, sign out.
const t = require('node:test'), a = require('node:assert'), { Twitch, noticeRow } = require('../lib/twitch');
const tick = () => new Promise(r => setTimeout(r, 5)), until = async f => { for (let i = 0; i < 400; i++) { if (f()) return; await tick(); } throw new Error('timed out'); };
function world({ deny = [], refreshOk = true } = {}) {
  const w = { socks: [], subs: [], polls: 0, tokens: 0, saved: [], status: [], visits: [], refreshOk, down: false, n: 0 };
  const res = (status, j) => ({ ok: status < 400, status, json: async () => j });
  const fetch = async (u, o) => {
    if (w.down) throw new Error('offline'); const b = o.body;
    if (u.endsWith('/device')) return res(200, { device_code: 'dev', user_code: 'ABCD', verification_uri: 'https://www.twitch.tv/activate?device-code=ABCD', interval: 0.005, expires_in: 5 });
    if (u.endsWith('/token')) {
      a.equal(b.get('client_secret'), null);
      if (b.get('grant_type') === 'refresh_token') return w.refreshOk ? res(200, { access_token: `a${++w.tokens}`, refresh_token: `r${w.tokens}` }) : res(400, { message: 'Invalid refresh token' });
      return ++w.polls < 3 ? res(400, { message: 'authorization_pending' }) : res(200, { access_token: `a${++w.tokens}`, refresh_token: `r${w.tokens}` });
    }
    if (u.endsWith('/validate')) return res(200, { user_id: '7', login: 'syro', expires_in: 14000 });
    const s = JSON.parse(b); w.subs.push(s); return deny.some(d => s.type.includes(d)) ? res(403, {}) : res(202, {});
  };
  class WebSocket { constructor(u) { this.url = u; w.socks.push(this); } close() { this.closed = true; } }
  w.t = new Twitch({ fetch, WebSocket, wait: 5 }); w.t.on('refresh', r => w.saved.push(r)); w.t.on('status', s => w.status.push(s)); w.t.on('visit', u => w.visits.push(u));
  w.send = (type, payload, s = w.socks.at(-1), id = `m${++w.n}`) => s.onmessage({ data: JSON.stringify({ metadata: { message_id: id, message_type: type, message_timestamp: '2026-12-31T10:00:00Z' }, payload }) });
  w.hello = (s, id = 's1') => w.send('session_welcome', { session: { id, keepalive_timeout_seconds: 10 } }, s); w.event = (type, event, s, id) => w.send('notification', { subscription: { type }, event }, s, id);
  w.last = () => w.status.at(-1); return w;
}
const line = (id, who, text, more) => ({ message_id: id, chatter_user_id: who, chatter_user_name: who, color: '#FF0000', badges: [], message: { text, fragments: [{ type: 'text', text }, { type: 'emote', text: 'Kappa', emote: { id: '25' } }] }, message_type: 'text', cheer: null, reply: null, ...more });
const online = async (o, how = { clientId: 'c', refresh: 'old' }) => { const w = world(o); w.t.start(how); await until(() => w.socks.length); w.hello(); await until(() => w.last()?.state === 'on'); return w; };

t('first sign-in shows a code, waits for you, then listens as you', async () => {
  const w = world(); w.t.start({ clientId: 'c' }, true); await until(() => w.socks.length);
  a.equal(w.status[0].code, 'ABCD'); a.equal(w.visits.length, 1); a.deepEqual(w.saved, ['r1']); w.hello(); await until(() => w.last().state === 'on');
  a.equal(w.subs[0].type, 'channel.chat.message'); a.deepEqual(w.subs[0].condition, { broadcaster_user_id: '7', user_id: '7' });
  a.deepEqual(w.subs.find(s => s.type === 'channel.follow').condition, { broadcaster_user_id: '7', moderator_user_id: '7' }); w.t.stop();
});
t('chat, redeems, follows and moderation', async () => {
  const w = await online(), ev = w.event;
  ev('channel.chat.message', line('1', 'Ann', 'hi ')); ev('channel.chat.message', line('1', 'Ann', 'hi '), undefined, 'm' + w.n); a.equal(w.t.rows.length, 1, 'the same message twice counts once');
  a.deepEqual(w.t.rows[0].parts, [{ t: 'hi ' }, { e: '25', t: 'Kappa' }]);
  ev('channel.chat.message', line('2', 'Bob', 'a song', { channel_points_custom_reward_id: 'x' }));
  ev('channel.channel_points_custom_reward_redemption.add', { id: 'r', user_id: 'Bob', user_name: 'Bob', user_input: 'a song', reward: { title: 'Pick a song', cost: 500 } });
  a.deepEqual(w.t.rows.map(r => r.kind), ['say', 'redeem'], 'a redeem with words shows once'); a.equal(w.t.rows[1].text, 'a song');
  ev('channel.channel_points_automatic_reward_redemption.add', { id: 'q', user_name: 'Bob', reward: { type: 'send_highlighted_message', channel_points: 100 } }); a.equal(w.t.rows.length, 2);
  ev('channel.follow', { user_id: '9', user_name: 'Cy' }); ev('channel.follow', { user_id: '9', user_name: 'Cy' }); a.equal(w.t.events.length, 1);
  ev('channel.chat.message', line('3', 'Dee', 'x', { cheer: { bits: 100 } })); a.equal(w.t.events[0].text, 'cheered 100 bits');
  ev('channel.chat.message_delete', { message_id: '1' }); a.deepEqual(w.t.rows.map(r => r.id), ['r', '3']); ev('channel.chat.clear_user_messages', { target_user_id: 'Dee' }); a.equal(w.t.rows.length, 1); ev('channel.chat.clear', {}); a.equal(w.t.rows.length, 0); w.t.stop();
});
t('subs, gifts and raids read well', () => {
  const n = (k, d, more) => noticeRow({ notice_type: k, [k]: d, chatter_user_name: 'Ann', message_id: '1', system_message: 'sys', ...more }, 0), say = r => r && `${r.name} ${r.text}`.trim();
  a.equal(say(n('sub', { sub_tier: '1000' })), 'Ann subscribed'); a.equal(say(n('sub', { is_prime: true, sub_tier: '1000' })), 'Ann subscribed with Prime');
  a.equal(say(n('resub', { cumulative_months: 7, sub_tier: '3000' })), 'Ann subscribed for 7 months, tier 3'); a.equal(say(n('community_sub_gift', { total: 1, sub_tier: '1000' }, { chatter_is_anonymous: true })), 'Someone gifted 1 sub');
  a.equal(n('sub_gift', { community_gift_id: 'g', recipient_user_name: 'Bob' }), null); a.equal(say(n('sub_gift', { recipient_user_name: 'Bob', sub_tier: '1000' })), 'Ann gifted a sub to Bob');
  a.equal(say(n('raid', { user_name: 'Cy', viewer_count: 42 })), 'Cy raided with 42 viewers'); a.equal(n('shared_chat_sub', {}), null); a.equal(say(n('watch_streak', {})), 'sys');
});
t('no channel points: chat still works, and a reward line is not lost', async () => {
  const w = await online({ deny: ['channel_points'] }); a.match(w.last().note, /point redeems/); w.event('channel.chat.message', line('2', 'Bob', 'x', { channel_points_custom_reward_id: 'x' })); a.equal(w.t.rows.length, 1); w.t.stop();
});
t('moving servers loses nothing and does not subscribe again', async () => {
  const w = await online(), old = w.socks[0], n = w.subs.length; w.send('session_reconnect', { session: { reconnect_url: 'wss://other' } }); const next = w.socks[1]; a.equal(next.url, 'wss://other');
  w.event('channel.chat.message', line('1', 'Ann', 'still here'), old); a.equal(w.t.rows.length, 1); a.ok(!old.closed); w.hello(next, 's2'); a.ok(old.closed);
  w.event('channel.chat.message', line('2', 'Ann', 'moved'), next); a.equal(w.t.rows.length, 2); a.equal(w.subs.length, n); w.t.stop();
});
t('a lost line comes back by itself and keeps the chat', async () => {
  const w = await online(); w.event('channel.chat.message', line('1', 'Ann', 'hi')); w.down = true; w.socks[0].onclose(); a.equal(w.last().state, 'waiting'); await tick(); await tick(); w.down = false;
  await until(() => w.socks.length === 2); w.hello(); await until(() => w.last().state === 'on'); a.equal(w.t.rows.length, 1); a.equal(w.visits.length, 0); w.t.stop();
});
t('signed out on its own: says so, never opens a page', async () => {
  const w = world({ refreshOk: false }); w.t.start({ clientId: 'c', refresh: 'old' }); await until(() => w.last()?.state === 'out'); a.equal(w.visits.length, 0); a.deepEqual(w.saved, [null]);
  const v = await online(); v.send('revocation', { subscription: { status: 'authorization_revoked' } }); a.equal(v.last().state, 'out'); a.ok(v.socks[0].closed);
});
t('stopping while signing in stays stopped', async () => { const w = world(); w.t.start({ clientId: 'c' }, true); await until(() => w.visits.length); w.t.stop(); await new Promise(r => setTimeout(r, 40)); a.equal(w.socks.length, 0); a.deepEqual(w.saved, []); });
