const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
test('everything the café looks put on is there to be worn', () => {
  let t; const art = path.join(__dirname, '../assets/art'), src = fs.readFileSync(path.join(__dirname, '../ui/themes/cafe.js'), 'utf8');
  vm.runInNewContext(src, { theme: x => { t = x; }, setInterval() {}, matchMedia: () => ({}) });
  for (const k of Object.values(t.looks)) { const m = k.wear.me; for (const [o, id] of [[t.banner, m.bannerArt], [t.deco, m.deco], [t.frame, m.frame], [t.frame, k.band], [t.effect, m.effect], [t.effect, k.fx], [t.trim, k.wear.trim]]) assert.ok(o[id], id); assert.ok(fs.existsSync(path.join(art, k.art)), k.art); }
  for (const f of src.match(/[\w-]+\.webp/g)) assert.ok(fs.existsSync(path.join(art, f)), f);
});
