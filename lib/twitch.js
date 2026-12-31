// Talks to Twitch: chat, channel point redeems, follows, subs and raids for your own channel. It only ever reads.
'use strict';
const { EventEmitter } = require('events');
const ID = 'https://id.twitch.tv/oauth2', API = 'https://api.twitch.tv/helix', LIVE = 'wss://eventsub.wss.twitch.tv/ws';
const SCOPES = ['user:read:chat', 'moderator:read:followers', 'channel:read:redemptions'];
// What to listen to. Chat has to work. The rest is allowed to be missing: channel points, for one, only exist for affiliates and partners.
const me = id => ({ broadcaster_user_id: id }), chat = id => ({ broadcaster_user_id: id, user_id: id });
const FEEDS = [
  ['channel.chat.message', '1', chat], ['channel.chat.notification', '1', chat, 'subs and raids'], ['channel.follow', '2', id => ({ ...me(id), moderator_user_id: id }), 'follows'],
  ['channel.channel_points_custom_reward_redemption.add', '1', me, 'point redeems'], ['channel.channel_points_automatic_reward_redemption.add', '2', me],
  ['channel.chat.message_delete', '1', chat], ['channel.chat.clear', '1', chat], ['channel.chat.clear_user_messages', '1', chat]];

// ---- Turning what Twitch sends into lines to show. Pure, so it can be tested.
const tier = t => ({ 2000: ', tier 2', 3000: ', tier 3' }[t] || ''), many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const parts = m => ((m && m.fragments) || []).map(f => f.type === 'emote' && f.emote ? { e: f.emote.id, t: f.text } : { t: f.text });
const ROLES = { broadcaster: 'Streamer', moderator: 'Mod', lead_moderator: 'Mod', vip: 'VIP' };
function chatRow(e, at) {
  const role = (e.badges || []).map(b => ROLES[b.set_id]).find(Boolean) || null;
  return { id: e.message_id, kind: 'say', uid: e.chatter_user_id, name: e.chatter_user_name, color: /^#[0-9a-f]{6}$/i.test(e.color || '') ? e.color : null, role, parts: parts(e.message), reply: e.reply ? e.reply.parent_user_name : null, bits: e.cheer ? e.cheer.bits : 0, hot: e.message_type === 'channel_points_highlighted', at };
}
const AUTO = { single_message_bypass_sub_mode: 'Message in sub-only chat', send_highlighted_message: 'Highlighted message', random_sub_emote_unlock: 'Random emote unlock', chosen_sub_emote_unlock: 'Emote unlock', chosen_modified_sub_emote_unlock: 'Modified emote unlock' };
const redeemRow = (e, at) => ({ id: e.id, kind: 'redeem', uid: e.user_id, name: e.user_name, title: e.reward.title || AUTO[e.reward.type] || 'A reward', cost: e.reward.cost ?? e.reward.channel_points ?? 0, text: e.user_input || '', at });
function noticeRow(e, at) {
  const k = e.notice_type, d = e[k] || {}, who = e.chatter_is_anonymous ? 'Someone' : e.chatter_user_name || 'Someone', said = (e.message && e.message.text) || '', row = (kind, name, text) => ({ id: e.message_id, kind, name, text, said, at });
  if (/^shared_chat_/.test(k)) return null; // It happened in somebody else's channel.
  if (k === 'sub') return row('sub', who, `subscribed${d.is_prime ? ' with Prime' : tier(d.sub_tier)}`);
  if (k === 'resub') return row('sub', who, `subscribed for ${many(d.cumulative_months, 'month')}${d.is_prime ? ' with Prime' : tier(d.sub_tier)}`);
  if (k === 'community_sub_gift') return row('gift', who, `gifted ${many(d.total, 'sub')}${tier(d.sub_tier)}`);
  if (k === 'sub_gift') return d.community_gift_id ? null : row('gift', who, `gifted a sub to ${d.recipient_user_name}${tier(d.sub_tier)}`); // One gift of 50 also arrives as 50 single ones.
  if (k === 'raid') return row('raid', d.user_name || who, `raided with ${many(d.viewer_count, 'viewer')}`);
  if (k === 'announcement' || k === 'unraid' || !e.system_message) return null;
  return row('other', '', e.system_message);
}

class Twitch extends EventEmitter {
  constructor({ fetch: f = fetch, WebSocket: W = globalThis.WebSocket, wait = 2000 } = {}) { super(); this.fetch = f; this.WS = W; this.wait = wait; this.run = 0; this.clear(); }
  clear() { this.rows = []; this.events = []; this.seen = []; }
  status(state, note, more) { this.emit('status', { state, note, ...more }); }
  // ask: true only when the person pressed Connect. Vigil never opens a sign-in page by itself.
  start({ clientId, refresh }, ask) { this.stop(); if (this.clientId !== clientId) this.clear(); this.clientId = clientId; this.refresh = refresh || null; this.tries = 0; this.go(this.run, ask); }
  stop() { this.run++; clearTimeout(this.timer); clearTimeout(this.quiet); clearInterval(this.hourly); this.drop(this.next); this.drop(this.ws); this.ws = this.next = null; this.access = null; }
  drop(ws) { if (ws) { ws.onmessage = ws.onclose = ws.onerror = null; try { ws.close(); } catch {} } }
  retry() { const run = this.run; clearTimeout(this.timer); clearTimeout(this.quiet); clearInterval(this.hourly); this.drop(this.next); this.drop(this.ws); this.ws = this.next = null; this.timer = setTimeout(() => this.go(run), Math.min(60000, this.wait * 2 ** this.tries++)); }
  signedOut() { this.stop(); this.refresh = null; this.emit('refresh', null); this.status('out', 'Twitch signed you out. Press Connect to sign in again.'); }

  async go(run, ask) {
    try {
      if (!ask || this.refresh) await this.renew(run).catch(e => { if (!e.over || !ask) throw e; });
      if (run !== this.run) return;
      if (!this.access) await this.signIn(run);
      if (run !== this.run) return;
      this.user = await this.check(); if (run !== this.run) return;
      this.hourly = setInterval(() => this.hour(run), 3600e3); this.open(LIVE, run);
    } catch (e) {
      if (run !== this.run) return;
      if (e.over) return this.signedOut();
      if (e.stop) return this.status('error', e.message);
      this.status('waiting', 'Cannot reach Twitch. Trying again.'); this.retry();
    }
  }
  async post(url, params) { const r = await this.fetch(url, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(params), signal: AbortSignal.timeout(15000) }); return { ok: r.ok, code: r.status, j: await r.json().catch(() => ({})) }; }
  // Each refresh token works once, so the new one is saved straight away.
  took(j) { this.access = j.access_token; this.refresh = j.refresh_token; this.emit('refresh', j.refresh_token); }
  async renew(run) {
    this.access = null; if (!this.refresh) throw Object.assign(new Error('Signed out'), { over: true });
    const { ok, code, j } = await this.post(`${ID}/token`, { client_id: this.clientId, grant_type: 'refresh_token', refresh_token: this.refresh }); if (run !== this.run) return;
    if (!ok) throw Object.assign(new Error(j.message || 'Sign-in failed'), { over: code === 400 || code === 401 }); this.took(j);
  }
  // Twitch shows a page with a code on it. You press Authorise there, and Vigil asks every few seconds whether you have.
  async signIn(run) {
    const { ok, code, j } = await this.post(`${ID}/device`, { client_id: this.clientId, scopes: SCOPES.join(' ') }); if (run !== this.run) return;
    if (!ok) throw Object.assign(new Error(code < 500 ? 'Twitch does not know that Client ID. Check it, and that Client Type is Public.' : 'Twitch is having trouble. Try again in a minute.'), { stop: true });
    this.status('asking', 'Press Authorise on the Twitch page that just opened.', { code: j.user_code, link: j.verification_uri }); this.emit('visit', j.verification_uri);
    const end = Date.now() + j.expires_in * 1000;
    while (Date.now() < end) {
      await new Promise(r => setTimeout(r, j.interval * 1000)); if (run !== this.run) return;
      const a = await this.post(`${ID}/token`, { client_id: this.clientId, scopes: SCOPES.join(' '), device_code: j.device_code, grant_type: 'urn:ietf:params:oauth:grant-type:device_code' }).catch(() => null); if (run !== this.run) return;
      if (!a || a.code >= 500 || /authorization_pending|slow_down/i.test(a.j.message || '')) continue;
      if (a.ok) return this.took(a.j);
      throw Object.assign(new Error(/secret/i.test(a.j.message || '') ? 'Set Client Type to Public in the Twitch developer page, then connect again.' : 'Twitch did not finish signing in. Press Connect to try again.'), { stop: true });
    }
    throw Object.assign(new Error('The code ran out. Press Connect to get a new one.'), { stop: true });
  }
  async check() {
    const r = await this.fetch(`${ID}/validate`, { headers: { authorization: `OAuth ${this.access}` }, signal: AbortSignal.timeout(15000) }); if (!r.ok) throw Object.assign(new Error(String(r.status)), { stale: r.status === 401 });
    const j = await r.json(); return { id: j.user_id, login: j.login, left: j.expires_in };
  }
  // Twitch asks apps to check in every hour. It is also when a token that is about to run out gets swapped.
  async hour(run) {
    try { const u = await this.check().catch(e => { if (e.stale) return { left: 0 }; throw e; }); if (run === this.run && u.left < 5400) await this.renew(run); } catch (e) { if (run === this.run && e.over) this.signedOut(); }
  }

  open(url, run) {
    const old = this.ws, ws = new this.WS(url), moving = url !== LIVE; if (moving) this.next = ws; else this.ws = ws;
    const lost = () => { if (run !== this.run || (ws !== this.ws && ws !== this.next)) return; if (ws === this.next) { this.next = null; if (this.ws) return; } this.status('waiting', 'Lost Twitch. Connecting again.'); this.retry(); };
    // Twitch promises to say something every few seconds. Silence means the line is dead, even if Windows has not noticed.
    const alive = s => { if (s) this.hush = (s + 10) * 1000; clearTimeout(this.quiet); this.quiet = setTimeout(() => { if (run === this.run) { this.status('waiting', 'Lost Twitch. Connecting again.'); this.retry(); } }, this.hush || 20000); };
    alive(); ws.onclose = lost; ws.onerror = () => {};
    ws.onmessage = ({ data }) => {
      let m; try { m = JSON.parse(data); } catch { return; } if (run !== this.run) return; const k = m.metadata.message_type; alive(k === 'session_welcome' && m.payload.session.keepalive_timeout_seconds);
      if (this.seen.includes(m.metadata.message_id)) return; this.seen = [m.metadata.message_id, ...this.seen].slice(0, 100);
      if (k === 'session_welcome') { this.tries = 0; if (moving) { this.ws = ws; this.next = null; this.drop(old); } else this.listen(m.payload.session.id, run).catch(e => { if (run !== this.run) return; if (e.over) return this.signedOut(); this.status('waiting', 'Twitch would not open your chat. Trying again.'); this.retry(); }); }
      else if (k === 'session_reconnect') this.open(m.payload.session.reconnect_url, run);
      else if (k === 'revocation') { if (/authorization_revoked|user_removed/.test(m.payload.subscription.status)) this.signedOut(); }
      else if (k === 'notification') this.event(m.payload.subscription.type, m.payload.event, Date.parse(m.metadata.message_timestamp) || Date.now());
    };
  }
  async subscribe([type, version, who], session, again) {
    const r = await this.fetch(`${API}/eventsub/subscriptions`, { method: 'POST', headers: { authorization: `Bearer ${this.access}`, 'client-id': this.clientId, 'content-type': 'application/json' }, body: JSON.stringify({ type, version, condition: who(this.user.id), transport: { method: 'websocket', session_id: session } }), signal: AbortSignal.timeout(9000) });
    if (r.status === 401 && !again) { await this.renew(this.run); return this.subscribe([type, version, who], session, true); }
    return r.ok || r.status === 409;
  }
  // Chat goes first and alone: Twitch hangs up unless something is asked for within ten seconds.
  async listen(session, run) {
    const [first, ...rest] = FEEDS; if (!await this.subscribe(first, session)) throw new Error('No chat'); if (run !== this.run) return;
    const got = await Promise.all(rest.map(f => this.subscribe(f, session, true).catch(() => false))); if (run !== this.run) return;
    this.redeems = got[2]; const miss = rest.filter((f, i) => !got[i] && f[3]).map(f => f[3]);
    this.status('on', `Connected to ${this.user.login}${miss.length ? `. Twitch did not allow: ${miss.join(', ')}` : ''}`, { login: this.user.login });
  }

  event(type, e, at) {
    if (type === 'channel.chat.message') {
      // A redeem with words arrives twice, as a redeem and as a chat line. The redeem carries both.
      if (!(e.channel_points_custom_reward_id && this.redeems)) this.say(chatRow(e, at)); if (e.cheer) this.happen({ id: e.message_id, kind: 'cheer', name: e.chatter_user_name, text: `cheered ${many(e.cheer.bits, 'bit')}`, said: '', at });
    } else if (type === 'channel.chat.notification') { if (e.notice_type === 'announcement') return this.say({ ...chatRow(e, at), hot: true }); const r = noticeRow(e, at); if (r) this.happen(r); }
    else if (type === 'channel.follow') this.happen({ id: `f${e.user_id}`, kind: 'follow', name: e.user_name, text: 'followed', said: '', at });
    else if (/custom_reward_redemption/.test(type)) this.say(redeemRow(e, at));
    else if (/automatic_reward_redemption/.test(type)) { if (!/^(send_highlighted_message|single_message_bypass_sub_mode)$/.test(e.reward.type)) this.say(redeemRow(e, at)); } // Those two already show up as the chat line itself.
    else if (type === 'channel.chat.message_delete') this.keep(this.rows.filter(r => r.id !== e.message_id));
    else if (type === 'channel.chat.clear') this.keep([]);
    else if (type === 'channel.chat.clear_user_messages') this.keep(this.rows.filter(r => r.uid !== e.target_user_id));
  }
  say(r) { this.keep([...this.rows, r].slice(-80)); }
  keep(rows) { this.rows = rows; this.emit('chat', rows); }
  // Following, unfollowing and following again counts once.
  happen(r) { this.events = [r, ...this.events.filter(x => x.id !== r.id)].slice(0, 30); this.emit('events', this.events); }
}
module.exports = { Twitch, chatRow, redeemRow, noticeRow };
