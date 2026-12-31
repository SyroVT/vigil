// Pure rules, no Electron and no Windows, so they can be tested anywhere.
'use strict';
const DAY = 86400000;
const pad = n => String(n).padStart(2, '0');
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function moon(date = new Date()) {
  const synodic = 29.530588853, newMoon = Date.UTC(2000, 0, 6, 18, 14);
  const age = ((((date - newMoon) / DAY) % synodic) + synodic) % synodic, f = age / synodic;
  const names = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
  return { phase: f, lit: Math.round((1 - Math.cos(2 * Math.PI * f)) / 2 * 100), name: names[Math.round(f * 8) % 8] };
}

function parseLrc(text) {
  const out = [];
  for (const line of String(text || '').split(/\r?\n/)) {
    const stamps = [...line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
    const words = line.replace(/\[[^\]]*\]/g, '').trim();
    for (const s of stamps) out.push({ t: +s[1] * 60 + +s[2], words });
  }
  return out.sort((a, b) => a.t - b.t);
}

function daysUntil(iso, now = new Date()) {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / DAY);
}

function streak(log, id, now = new Date()) {
  let n = 0; const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!(log[dayKey(d)] || []).includes(id)) d.setDate(d.getDate() - 1); // today may still be open
  while ((log[dayKey(d)] || []).includes(id)) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// Which chat app a notification or a process belongs to.
const APPS = [
  { key: 'whatsapp', name: 'WhatsApp', re: /whatsapp/i, open: 'whatsapp:' },
  { key: 'discord', name: 'Discord', re: /discord/i, open: 'discord:' },
  { key: 'telegram', name: 'Telegram', re: /telegram/i, open: 'tg:' },
  { key: 'teams', name: 'Teams', re: /teams/i, open: 'msteams:' },
  { key: 'zoom', name: 'Zoom', re: /zoom/i, open: 'zoommtg:' },
  { key: 'slack', name: 'Slack', re: /slack/i, open: 'slack:' },
  { key: 'signal', name: 'Signal', re: /signal/i, open: 'sgnl:' },
];
const chatApp = s => APPS.find(a => a.re.test(s || '')) || null;
const BROWSER = /chrome|msedge|firefox|brave|opera|arc\.exe|vivaldi/i;

// How far a time zone is ahead of UTC, in milliseconds.
const zone = (tz, at) => { try { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(at).map(x => [x.type, +x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(at / 6e4) * 6e4; } catch { return 0; } };
// The next time a schedule like "25 5,11,17 * * *" comes round. Times are UTC unless it starts with CRON_TZ=Area/City.
function nextRun(cron, now = Date.now()) {
  const tz = (cron.match(/^CRON_TZ=(\S+)/) || [])[1], [m, hr, dom, mon, dow] = cron.replace(/^CRON_TZ=\S+\s+/, '').trim().split(/\s+/), off = tz ? zone(tz, now) : 0;
  const fit = (f, v) => f === '*' || f.split(',').some(p => { const [r, s] = p.split('/'), [a, b] = r === '*' ? [0, 99] : r.split('-').map(Number); return s ? v >= a && v <= (b ?? 99) && (v - a) % +s === 0 : v >= a && v <= (b ?? a); });
  const t = new Date(Math.floor((now + off) / 6e4) * 6e4 + 6e4);
  for (let i = 0; i < 60 * 24 * 32; i++, t.setTime(t.getTime() + 6e4)) if (fit(m, t.getUTCMinutes()) && fit(hr, t.getUTCHours()) && fit(dom, t.getUTCDate()) && fit(mon, t.getUTCMonth() + 1) && (fit(dow, t.getUTCDay()) || (t.getUTCDay() === 0 && fit(dow, 7)))) return t.getTime() - off;
  return null;
}
const isFriend = m => m.app === 'discord' && /friend request/i.test(`${m.from} ${m.text}`);

function asMessage(n) {
  const app = chatApp(`${n.app} ${n.aumid}`), t = (n.texts || []).filter(Boolean);
  return { id: n.id, app: app ? app.key : null, appName: app ? app.name : n.app || 'Windows', aumid: n.aumid, from: t[0] || n.app || '', text: t.slice(1).join('\n'), at: n.at };
}
const RINGING = /\b(incoming|is calling|calling you|ringing)\b|\b(voice|video|group) call\b/i;
const MISSED = /\b(missed|ended|declined|no answer)\b/i;
function ringing(msgs, now = Date.now()) {
  return msgs.find(m => m.app && now - m.at < 60000 && RINGING.test(`${m.from} ${m.text}`) && !MISSED.test(`${m.from} ${m.text}`)) || null;
}

/* One call, worked out from three witnesses, best first:
   Discord itself (who is in it, who is talking), then the Windows microphone record, then a ringing pop-up. */
function currentCall({ discord, mic, msgs, micMuted, now = Date.now() }) {
  if (discord && discord.channel) return { app: 'discord', appName: 'Discord', state: 'live', title: discord.channel, people: discord.people, since: discord.since, muted: !!discord.mute, can: { mute: true, deafen: true, leave: true }, deaf: !!discord.deaf };
  const live = (mic || []).map(m => ({ ...m, app: chatApp(m.id) })).find(m => m.app);
  if (live) return { app: live.app.key, appName: live.app.name, state: 'live', title: `${live.app.name} call`, people: [], since: live.since, muted: !!micMuted, can: { mute: true, leave: live.app.key === 'whatsapp' } };
  const web = (mic || []).find(m => BROWSER.test(m.id));
  const ring = ringing(msgs || [], now);
  if (ring) return { app: ring.app, appName: ring.appName, state: 'ringing', title: ring.from, people: [], since: ring.at, id: ring.id, muted: false, can: { answer: ring.app === 'whatsapp' } };
  if (web) return { app: 'browser', appName: 'Browser', state: 'live', title: 'Browser call', people: [], since: web.since, muted: !!micMuted, can: { mute: true } };
  return null;
}

// Dock: pinned apps first, then anything else that is open, one tile per app.
// Windows keeps some windows open that nobody would call an app.
const HIDE = /textinputhost|lockapp|shellexperiencehost|searchhost|startmenuexperience|nvidia overlay|radeonsoftware|gamebar|xboxgamingoverlay|vigil-setup/i;
const base = p => (p || '').split(/[\\/]/).pop().toLowerCase();
function dockItems(pins, wins) {
  const items = pins.map(p => ({ ...p, pinned: true, wins: [] }));
  for (const w of wins || []) {
    if (HIDE.test(`${w.exe || ''} ${w.aumid || ''} ${w.title}`)) continue;
    const it = items.find(i => (w.aumid && i.id === w.aumid) || (i.exe && base(i.exe) === base(w.exe)) || (known(w) && known(w) === (known(i) || i.name)));
    if (it) it.wins.push(w);
    else items.push({ id: w.aumid || w.exe || w.title, exe: w.exe, name: known(w) || w.name || nice(w), pinned: false, wins: [w] });
  }
  return items;
}
const KNOWN = [[/steamwebhelper|\\steam\.exe/i, 'Steam'], [/\\upc\.exe|ubisoft/i, 'Ubisoft Connect'], [/epicgameslauncher/i, 'Epic Games'], [/\\discord\.exe/i, 'Discord'], [/\\chrome\.exe/i, 'Chrome'], [/\\explorer\.exe/i, 'File Explorer'], [/systemsettings|immersivecontrolpanel/i, 'Settings'], [/whatsapp/i, 'WhatsApp'], [/spotify/i, 'Spotify'], [/\\msedge\.exe/i, 'Edge']];
const known = w => (KNOWN.find(k => k[0].test(`${w.exe || ''} ${w.aumid || ''}`)) || [])[1];
const nice = w => { const b = base(w.exe).replace(/\.exe$/, ''); return b ? b[0].toUpperCase() + b.slice(1) : w.title; };

const distracting = (title, list) => (list || []).find(x => x.trim() && (title || '').toLowerCase().includes(x.trim().toLowerCase())) || null;

/* Two profiles, Casual and Work. The one on show lives in the settings themselves, so nothing else has to know about profiles.
   The other waits whole under `profiles` until it is its turn. Lists and facts (tasks, notes, habits, city) are shared. */
const PROFILES = { casual: 'Casual', work: 'Work' };
const OWN = ['look', 'photo', 'fx', 'glass', 'eyes', 'font', 'me', 'islandTuck', 'dockShow', 'sound', 'peeks', 'quietApps', 'pet', 'widgets', 'pins'];
// How Work looks before anyone has touched it: calm, still, nothing personal on show. The dock starts with the same apps.
const workStart = s => ({
  look: 'fog', photo: null, fx: false, glass: 'frosted', eyes: 'off', peeks: false, pet: { ...s.pet, on: false }, sound: { ...s.sound, at: 'off', pill: false },
  me: { name: (s.me || {}).name || 'You', line: '', status: 'online', picture: null, font: 'clean', frame: 'none' },
  widgets: [{ id: 'k1', type: 'profile', side: 'l', x: 48, y: 64 }, { id: 'k2', type: 'clock', side: 'l', x: 388, y: 60 }, { id: 'k3', type: 'weather', side: 'l', x: 388, y: 252 }],
});
const own = s => Object.fromEntries(OWN.filter(k => k in s).map(k => [k, s[k]]));
// The settings to change to show the other profile. A kept profile from an older version may miss newer settings, so those come from `base`.
function toProfile(s, to, base) {
  const from = s.profile || 'casual'; if (!Object.hasOwn(PROFILES, to) || to === from) return null;
  const kept = (s.profiles || {})[to] || { ...own(s), ...(to === 'work' ? workStart(s) : {}) }, next = { ...own(base), ...kept };
  next.sound = { ...base.sound, ...next.sound }; const profiles = { ...s.profiles, [from]: own(s) }; delete profiles[to];
  return structuredClone({ ...next, profile: to, profiles });
}
// Every picture any profile still uses, so tidying up after one never empties the other.
const inUse = (s, get) => [s, ...Object.values(s.profiles || {})].map(get).filter(Boolean);

module.exports = { PROFILES, toProfile, inUse, nextRun, isFriend, dayKey, moon, parseLrc, daysUntil, streak, asMessage, ringing, currentCall, chatApp, APPS, dockItems, distracting };
