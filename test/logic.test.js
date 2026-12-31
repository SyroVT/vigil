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
t('a widget waits on monitor 1 until its own monitor is there', () => {
  const P = require('../ui/place.js'), w = { id: 'a', side: 'l', x: 40, y: 60 }, v = P.send({ ...w, id: 'b' }, 2), ids = (me, n) => P.here([w, v], me, n).map(x => x.id);
  a.deepEqual(ids(1, 1), ['a', 'b']); a.deepEqual(ids(1, 2), ['a']); a.deepEqual(ids(2, 2), ['b']);
  // Each monitor remembers its own place, so unplugging and plugging back in puts it where it was on both.
  const m = P.move(v, 2, { side: 'r', x: 10, y: 20 }); a.deepEqual([P.spot(m, 1).x, P.spot(m, 2).x, P.spot(m, 2).side], [40, 10, 'r']); a.equal(P.spot(v, 2).x, 40);
  const n = P.move(m, 1, { side: 'l', x: 99, y: 5 }); a.deepEqual([P.spot(n, 1).x, P.spot(n, 2).x, n.screen], [99, 10, 2]);
});
t('a game only covers the monitor it is on', () => {
  const one = [0, 0, 2560, 1440], two = [-1920, 200, 0, 1280];
  a.equal(L.monitorAt(one, [one, two]), 1); a.equal(L.monitorAt(two, [one, two]), 2); a.equal(L.monitorAt([2560, 0, 4480, 1080], [one, two]), 3); a.equal(L.monitorAt(two, [one, null]), 3);
  a.ok(L.covers(1, 1) && !L.covers(1, 2) && L.covers(0, 1) && L.covers(0, 2) && !L.covers(3, 1));
});
t('schedules', () => {
  const now = Date.UTC(2026, 11, 31, 16, 0);
  a.equal(L.nextRun('25 5,11,17 * * *', now), Date.UTC(2026, 11, 31, 17, 25)); a.equal(L.nextRun('CRON_TZ=Africa/Johannesburg 49 6 * * *', now), Date.UTC(2027, 0, 1, 4, 49)); a.equal(L.nextRun('0 9 * * 1-5', now), Date.UTC(2027, 0, 1, 9, 0)); a.equal(L.nextRun('*/15 * * * *', now), now + 9e5);
});
t('friend requests are kept apart from messages', () => { const m = x => L.asMessage({ id: 1, app: 'Discord', texts: x, at: 1 }); a.ok(L.isFriend(m(['bot123', 'sent you a friend request']))); a.ok(!L.isFriend(m(['Kabelo', 'you on?']))); });
