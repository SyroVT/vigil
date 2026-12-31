// Pretend data, so Vigil can be tried and tested on a machine that is not Windows. Every name, song and line here is made up.
'use strict';
const L = require('./logic');
const apps = ['Files', 'Browser', 'WhatsApp', 'Discord', 'Music', 'Steam', 'Code', 'Notes', 'Camera', 'Calculator'].map(n => ({ name: n, id: `demo.${n}` }));
const files = [{ name: 'Mood for the lounge.pdf', path: '/demo/Mood for the lounge.pdf' }, { name: 'Exam notes.docx', path: '/demo/Exam notes.docx' }, { name: 'Moodboard final.png', path: '/demo/Moodboard final.png' }];
const art = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#2b3a67"/><stop offset="1" stop-color="#e8825a"/></linearGradient></defs><rect width="200" height="200" fill="url(#g)"/><circle cx="100" cy="120" r="46" fill="#ffd9a0"/><path d="M0 130q50-20 100 0t100 0v70H0z" fill="#1b2140"/></svg>');
module.exports = {
  apps, files, tasks: [{ name: 'Morning brief', cron: '55 5 * * *' }, { name: 'Check-in', cron: '25 5,11,17 * * *' }],
  run({ S, set, live, setVoice, notify, media, redock, cfg, heard }) {
    const now = Date.now(), day = n => L.dayKey(new Date(now - n * 864e5));
    if (!S.pins.length) S.pins = apps.slice(0, 7).map(a => ({ id: a.id, name: a.name }));
    if (!Object.keys(S.habitLog).length) S.habitLog = { [day(0)]: ['h2'], [day(1)]: ['h1', 'h2', 'h3'], [day(2)]: ['h1', 'h2'], [day(3)]: ['h2', 'h3'], [day(5)]: ['h1'] };
    if (!S.tasks.length) S.tasks = [{ id: 'a', text: 'Book the car service', done: false }, { id: 'b', text: 'Read chapter four', done: true }, { id: 'c', text: 'Call the plumber back', done: false }];
    S.water = { ...S.water, day: L.dayKey(), n: 5 };
    media({ title: 'Porch Light', artist: 'The Night Herons', album: 'Warm Brick', art, playing: true, pos: 14, len: 214, at: now, app: 'Music' });
    set({ lyrics: [{ t: 0, words: 'Kettle on and the gate swings wide' }, { t: 8, words: 'Somebody parked where the shadows hide' }, { t: 16, words: 'Porch light says there is room inside' }, { t: 24, words: 'Stay until the crickets are tired' }, { t: 32, words: '' }],
      weather: { city: S.city.name, temp: 24, text: 'Partly cloudy', icon: 'cloud-sun', hi: 28, lo: 16, hours: [14, 15, 16, 17, 18, 19].map((h, i) => ({ h, t: [24, 26, 27, 25, 22, 20][i], rain: [0, 5, 20, 60, 70, 30][i] })) },
      stats: { cpu: 18, ram: 46, disk: 71 }, audio: { volume: .62, muted: false, micMuted: false, apps: [{ app: 'C:\\a\\Music.exe', v: .8 }, { app: 'C:\\a\\Discord.exe', v: .55 }, { app: 'C:\\a\\Browser.exe', v: .3 }] },
      clips: [{ id: 1, kind: 'text', text: 'Gate code changes on Friday' }, { id: 2, kind: 'text', text: 'https://example.com/recipes/potjie' }, { id: 3, kind: 'image', src: art, full: art }],
      shelf: [{ path: '/demo/a.png', name: 'cover idea.png', src: art }, { path: '/demo/b.mp4', name: 'clip 03.mp4', src: null }],
      status: Object.fromEntries(['media', 'notifications', 'calls', 'windows', 'audio', 'stats', 'clipboard', 'front'].map(f => [f, { feature: f, ok: true }])) });
    live.windows = [{ hwnd: '1', title: 'Music', aumid: 'demo.Music' }, { hwnd: '2', title: 'Code', aumid: 'demo.Code' }, { hwnd: '3', title: 'Discord', aumid: 'demo.Discord' }];
    const msg = (id, app, from, text, ago) => ({ id, app, aumid: app, texts: [from, text], at: now - ago });
    const list = [msg(1, 'WhatsApp', 'Lindi', 'Are we still on for the braai tomorrow?', 6e5), msg(2, 'Telegram', 'Running club', 'Route is up for Saturday', 3e6), msg(3, 'Discord', 'Kabelo', 'you on tonight? we need a fourth', 1.2e5), msg(4, 'Discord', 'Zoë (#clips, The Lounge)', '@you that last round was unreal, go look at what I posted', 9e5), msg(5, 'Discord', 'Marcus', 'sent the link', 4e6), msg(6, 'Discord', 'xX_bot_Xx', 'sent you a friend request', 1e5), msg(7, 'Claude', 'Vigil overhaul', 'Your task is finished', 3e5)];
    notify(list);
    const say = (id, name, color, parts, more) => ({ id: 't' + id, kind: 'say', uid: name, name, color, role: null, parts: [].concat(parts).map(t => ({ t })), reply: null, bits: 0, hot: false, at: now, ...more });
    set({ tevents: [{ id: 'e1', kind: 'follow', name: 'mossy_kettle', text: 'followed', said: '', at: now - 4e4 }, { id: 'e2', kind: 'sub', name: 'TinFoxx', text: 'subscribed for 7 months', said: 'seven months of bad aim, love it here', at: now - 3e5 }, { id: 'e3', kind: 'gift', name: 'Paper_Lantern', text: 'gifted 5 subs', said: '', at: now - 9e5 }, { id: 'e4', kind: 'raid', name: 'NightHeronTV', text: 'raided with 42 viewers', said: '', at: now - 2e6 }],
      tchat: [say(1, 'TinFoxx', '#1E90FF', 'that jump was not even close'), say(2, 'mossy_kettle', '#0000FF', 'first time here, is this a randomiser?'), say(3, 'Paper_Lantern', '#FF7F50', 'yes, ends when they fall in the lava', { reply: 'mossy_kettle', role: 'Mod' }), { id: 't4', kind: 'redeem', name: 'crumbs42', title: 'Hydrate', cost: 500, text: '', at: now }, say(5, 'crumbs42', null, 'drink up'), { id: 't6', kind: 'redeem', name: 'TinFoxx', title: 'Pick the next song', cost: 2500, text: 'something with a trumpet please', at: now }, say(7, 'NightHeronTV', '#9ACD32', 'hello from the raid', { role: 'VIP' }), say(8, 'mossy_kettle', '#0000FF', 'please read this one out loud', { hot: true })] });
    let beat = 0; if (heard) setInterval(() => { beat += .033; const kick = Math.pow(Math.max(0, Math.cos(beat * 6.28 * 1.9)), 6); heard(Array.from({ length: 48 }, (_, i) => Math.round(Math.max(0, Math.min(99, (i < 9 ? 34 + 60 * kick : 58 * Math.exp(-i / 30)) * (.55 + .45 * Math.sin(i * 1.7 + beat * (3 + i % 5)) * Math.cos(i * .6 - beat * 2.3)) + (i === 14 || i === 22 ? 40 * Math.abs(Math.sin(beat * 2 + i)) : 0)))))); }, 33);
    process.on('message', m => { if (m === 'x') process.exit(); });
    module.exports.message = () => notify([{ ...msg(Date.now(), 'WhatsApp', 'Lindi', 'I will bring the salad and the good chairs', 0) }, ...list]);
    module.exports.ring = () => notify([{ ...msg(99, 'WhatsApp', 'Lindi', 'Incoming voice call', 0), at: Date.now() }, ...list]);
    module.exports.unring = () => notify(list);
    module.exports.discord = () => setVoice({ channel: 'Late lounge', since: Date.now() - 754000, mute: false, deaf: false, people: [{ id: '1', name: 'You', me: true, talking: false }, { id: '2', name: 'Kabelo', talking: true }, { id: '3', name: 'Zoë', muted: true }, { id: '4', name: 'Marcus', talking: false }] });
  },
};
