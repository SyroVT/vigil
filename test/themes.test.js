const test = require('node:test'), assert = require('node:assert');
global.LOOKS = { omen: {}, ash: {}, cat: { wear: { me: { plate: 'paws' }, pet: { kind: 'cat', name: 'Mochi' }, trim: 'paws' } }, dog: { wear: { me: { deco: 'dogears' }, pet: { kind: 'dog' } } } };
const { wearLook } = require('../ui/themes.js');
const mine = { look: 'omen', me: { name: 'Sam', picture: 'p.png', banner: 'b.png', plate: 'eyes', frame: 'thorns' }, pet: { on: false, kind: 'crow', name: 'Soot' }, trim: 'none' };
const step = (c, id) => ({ ...c, ...wearLook(c, id) });

test('a themed look dresses the card and keeps the name and pictures', () => {
  const c = step(mine, 'cat');
  assert.deepEqual(c.me, { name: 'Sam', picture: 'p.png', banner: 'b.png', plate: 'paws' });
  assert.equal(c.pet.kind, 'cat'); assert.equal(c.pet.on, false); assert.equal(c.trim, 'paws');
});
test('an ordinary look afterwards puts your own card back, by any route', () => {
  let c = step(step(step(mine, 'cat'), 'dog'), 'cat'); c = { ...c, me: { ...c.me, name: 'Alex' } }; c = step(c, 'ash');
  assert.deepEqual(c.me, { ...mine.me, name: 'Alex' }); assert.deepEqual(c.pet, mine.pet); assert.equal(c.trim, 'none'); assert.equal(c.plain, null);
});
test('between ordinary looks nothing but the look changes', () => assert.deepEqual(wearLook(mine, 'ash'), { look: 'ash', photo: null }));
