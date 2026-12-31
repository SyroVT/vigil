const t = require('node:test'), a = require('node:assert'), L = require('../lib/logic');
t('moon phases on known dates', () => {
  a.equal(L.moon(new Date('2024-01-25T17:54Z')).name, 'Full moon'); a.equal(L.moon(new Date('2024-02-09T23:00Z')).name, 'New moon'); a.ok(L.moon(new Date('2024-01-25T17:54Z')).lit > 97);
});
t('lrc', () => a.deepEqual(L.parseLrc('[ar:x]\n[00:12.50]two\n[00:01.00][01:00.00]one'), [{ t: 1, words: 'one' }, { t: 12.5, words: 'two' }, { t: 60, words: 'one' }]));
t('countdown ignores time of day', () => { a.equal(L.daysUntil('2027-01-01', new Date(2026, 11, 31, 23, 59)), 1); a.equal(L.daysUntil('2026-12-31', new Date(2026, 11, 31, 0, 1)), 0); });
t('streak survives a day that is still open', () => { const now = new Date(2026, 11, 31, 9), log = { '2026-12-30': ['g'], '2026-12-29': ['g'], '2026-12-27': ['g'] }; a.equal(L.streak(log, 'g', now), 2); log['2026-12-31'] = ['g']; a.equal(L.streak(log, 'g', now), 3); });
const now = 1e12, wa = (from, text, ago = 1000) => L.asMessage({ id: 1, app: 'WhatsApp', aumid: '5319275A.WhatsAppDesktop_cv1g1gvanyjgm!App', texts: [from, text], at: now - ago });
t('a WhatsApp message is not a call', () => a.equal(L.currentCall({ msgs: [wa('Sam', 'dinner at 7?')], mic: [], now }), null));
t('ringing, then live, then missed', () => {
  a.equal(L.currentCall({ msgs: [wa('Sam', 'Incoming voice call')], mic: [], now }).state, 'ringing');
  const c = L.currentCall({ msgs: [wa('Sam', 'Incoming voice call')], mic: [{ id: '5319275A.WhatsAppDesktop_cv1g1gvanyjgm', since: now }], now });
  a.equal(c.state, 'live'); a.equal(c.app, 'whatsapp'); a.ok(c.can.leave);
  a.equal(L.currentCall({ msgs: [wa('Sam', 'Missed voice call')], mic: [], now }), null);
  a.equal(L.currentCall({ msgs: [wa('Sam', 'Incoming video call', 120000)], mic: [], now }), null);
});
t('Discord details beat the microphone guess', () => { const c = L.currentCall({ discord: { channel: 'Lounge', people: [{}], mute: true }, mic: [{ id: 'C:\\x\\Discord.exe' }], msgs: [] }); a.equal(c.title, 'Lounge'); a.ok(c.muted && c.can.deafen); });
t('a recorder using the mic is not a call', () => a.equal(L.currentCall({ mic: [{ id: 'C:\\Program Files\\obs64.exe' }], msgs: [] }), null));
t('dock groups windows onto pins', () => {
  const d = L.dockItems([{ id: 'Spotify', exe: 'C:\\a\\Spotify.exe', name: 'Spotify' }], [{ hwnd: '1', exe: 'D:\\b\\spotify.EXE', title: 's' }, { hwnd: '2', exe: 'C:\\code.exe', title: 'x' }, { hwnd: '3', exe: 'C:\\code.exe', title: 'y' }]);
  a.equal(d.length, 2); a.equal(d[0].wins.length, 1); a.equal(d[1].wins.length, 2); a.equal(d[1].name, 'Code');
});
t('focus list', () => { a.equal(L.distracting('Cats - YouTube - Chrome', ['reddit', 'youtube']), 'youtube'); a.equal(L.distracting('Report.docx', ['', ' ']), null); });
t('dock uses the names people know and joins helpers to their app', () => {
  const d = L.dockItems([{ id: 'C:\\Steam\\steam.exe', exe: 'C:\\Steam\\steam.exe', name: 'Steam' }], [{ hwnd: '1', exe: 'C:\\Steam\\bin\\steamwebhelper.exe', title: 'Steam' }, { hwnd: '2', exe: 'G:\\u\\upc.exe', title: 'x' }, { hwnd: '3', aumid: 'windows.immersivecontrolpanel_cw5n1h2txyewy!x', title: 'Settings' }, { hwnd: '4', exe: 'C:\\W\\LockApp.exe', title: 'Lock' }]);
  a.deepEqual(d.map(x => x.name), ['Steam', 'Ubisoft Connect', 'Settings']); a.equal(d[0].wins.length, 1);
});
t('schedules', () => {
  const now = Date.UTC(2026, 11, 31, 16, 0);
  a.equal(L.nextRun('25 5,11,17 * * *', now), Date.UTC(2026, 11, 31, 17, 25)); a.equal(L.nextRun('CRON_TZ=Africa/Johannesburg 49 6 * * *', now), Date.UTC(2027, 0, 1, 4, 49)); a.equal(L.nextRun('0 9 * * 1-5', now), Date.UTC(2027, 0, 1, 9, 0)); a.equal(L.nextRun('*/15 * * * *', now), now + 9e5);
});
t('friend requests are kept apart from messages', () => { const m = x => L.asMessage({ id: 1, app: 'Discord', texts: x, at: 1 }); a.ok(L.isFriend(m(['bot123', 'sent you a friend request']))); a.ok(!L.isFriend(m(['Kabelo', 'you on?']))); });
const base = { look: 'omen', photo: null, sound: { style: 'wave', at: 'bottom' }, me: { name: 'You' }, pet: { on: true, name: 'Soot' }, peeks: true, widgets: [], pins: [], tasks: [], profile: 'casual', profiles: {} };
const mine = { ...base, photo: 'C:\\a.png', me: { name: 'Sam', picture: 'C:\\me\\picture-1.png' }, widgets: [{ id: 'w1', type: 'discord', side: 'r', x: 5, y: 6, extra: 1 }], tasks: ['t'] };
t('work starts plain and shows nothing personal', () => { const w = { ...mine, ...L.toProfile(mine, 'work', base) }; a.equal(w.profile, 'work'); a.equal(w.photo, null); a.equal(w.me.name, 'Sam'); a.ok(!w.me.picture && !w.peeks && !w.pet.on); a.ok(!w.widgets.some(x => x.type === 'discord')); a.deepEqual(w.tasks, ['t']); });
t('flipping there and back loses nothing, and edits stay in their own profile', () => {
  const w = { ...mine, ...L.toProfile(mine, 'work', base) }; w.look = 'berg'; w.tasks = ['t', 'u']; w.widgets[0].x = 999;
  const c = { ...w, ...L.toProfile(w, 'casual', base) }; a.deepEqual(c.widgets, mine.widgets); a.equal(c.look, 'omen'); a.equal(c.photo, mine.photo); a.deepEqual(c.me, mine.me); a.deepEqual(c.tasks, ['t', 'u']);
  const again = { ...c, ...L.toProfile(c, 'work', base) }; a.equal(again.look, 'berg'); a.equal(again.widgets[0].x, 999);
});
t('switching to the same or an unknown profile does nothing', () => { a.equal(L.toProfile(mine, 'casual', base), null); a.equal(L.toProfile(mine, 'constructor', base), null); });
t('a kept profile gains settings added later', () => { const s = { ...mine, profiles: { work: { look: 'fog', sound: { at: 'off' } } } }, w = L.toProfile(s, 'work', { ...base, glass: 'smoked' }); a.equal(w.glass, 'smoked'); a.equal(w.sound.style, 'wave'); a.equal(w.sound.at, 'off'); });
t('pictures of both profiles count as in use', () => { const w = { ...mine, ...L.toProfile(mine, 'work', base) }; a.deepEqual(L.inUse(w, x => x.photo), [mine.photo]); a.deepEqual(L.inUse(w, x => x.me && x.me.picture), [mine.me.picture]); });
