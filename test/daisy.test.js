const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
test('everything the daisy looks put on is there to be worn', () => {
  let t; global.theme = x => { t = x; }; require('../ui/themes/daisy.js');
  const has = (o, id) => assert.ok(o[id], id), at = f => assert.ok(fs.existsSync(path.join(__dirname, '../assets/art', f)), f);
  for (const k of Object.values(t.looks)) {
    const w = k.wear; has(t.banner, w.me.bannerArt); has(t.deco, w.me.deco); has(t.frame, w.me.frame); has(t.frame, k.band); has(t.effect, w.me.effect); has(t.pet, w.pet.kind); has(t.pet[w.pet.kind].coats, w.pet.coat); has(t.trim, w.trim);
    if (k.fx !== 'rain') has(t.effect, k.fx); at(k.art);
  }
  for (const f of ['daisy.webp', 'petal.webp', 'butterfly.webp', 'cup.webp', 'phonebox.jpg', 'nightpool.jpg', 'fireworks.jpg', 'butterflies.jpg', 'rainstreet.jpg', 'coffee.jpg']) at('daisy/' + f);
});
