const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
test('everything the Reze look puts on is there to be worn', () => {
  let t; global.theme = x => { t = x; }; require('../ui/themes/reze.js');
  const k = t.looks.reze, w = k.wear, has = (o, id) => assert.ok(o[id], id);
  has(t.banner, w.me.bannerArt); has(t.deco, w.me.deco); has(t.frame, w.me.frame); has(t.frame, k.band); has(t.effect, w.me.effect); has(t.effect, k.fx); has(t.pet, w.pet.kind); has(t.pet[w.pet.kind].coats, w.pet.coat); has(t.trim, w.trim);
  assert.ok(fs.existsSync(path.join(__dirname, '../assets/art', k.art)));
});
