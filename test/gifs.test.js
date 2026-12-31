const t = require('node:test'), a = require('node:assert'), G = require('../lib/gifs');
const f = (n, w = 200, ht = 100) => ({ url: `https://static.klipy.com/${n}`, width: w, height: ht, size: 1 });
const full = { title: 'Rain', type: 'gif', file: { md: { gif: f('m.gif'), webm: f('m.webm'), jpg: f('m.jpg') }, sm: { webp: f('s.webp') } } };
const reply = (status, j) => async u => { reply.url = u; return { status, ok: status < 300, json: async () => j }; };
t('picks the light video to keep, a small moving one for the grid, and a still', () => {
  const r = G.read({ result: true, data: { data: [full], has_next: true } });
  a.deepEqual(r, { more: true, items: [{ title: 'Rain', src: 'https://static.klipy.com/m.webm', still: 'https://static.klipy.com/m.jpg', thumb: 'https://static.klipy.com/s.webp', ratio: 2 }] });
});
t('keeps their order, and skips adverts and links from anywhere else', () => {
  const two = { ...full, title: 'Two' }, bad = { ...full, file: { md: { webm: { url: 'https://static.klipy.com.evil.test/x.webm' } }, xs: { webp: f('s.webp') } } };
  a.deepEqual(G.read({ data: { data: [two, { type: 'ad' }, bad, full] } }).items.map(x => x.title), ['Two', 'Rain']); a.deepEqual(G.read(null), { items: [], more: false });
  for (const u of ['http://static.klipy.com/a', 'file:///c:/a.webm', 'https://static.klipy.com:8/a', 'https://x@static.klipy.com/a', '']) a.ok(!G.ours(u), u);
});
t('nothing typed shows what is popular, words search', async () => {
  const ok = reply(200, { result: true, data: { data: [] } }); await G.find('k/1', ' ', 1, ok); a.match(reply.url, /\/v1\/k%2F1\/gifs\/trending\?/); await G.find('k', 'red & blue', 2, ok); a.match(reply.url, /\/gifs\/search\?page=2.*q=red\+%26\+blue/);
});
t('says what went wrong in plain words', async () => {
  await a.rejects(G.find('k', '', 1, reply(429)), /100 an hour/); await a.rejects(G.find('k', '', 1, reply(401, {})), { code: 'key' }); await a.rejects(G.find('k', '', 1, reply(200, { result: false })), { code: 'key' });
  await a.rejects(G.find('k', '', 1, reply(503)), /trouble/); await a.rejects(G.find('k', '', 1, async () => { throw new Error('x'); }), /internet/);
});
