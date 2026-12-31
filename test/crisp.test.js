'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { resample, fitSize, askSize } = require('../ui/crisp.js');
const fill = (w, h, f) => { const a = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) a.set(f(x, y), (y * w + x) * 4); return a; };

test('a flat colour stays that colour at any size', () => {
  for (const n of [42, 57, 113]) { const o = resample(fill(96, 96, () => [30, 215, 96, 255]), 96, 96, n, n); assert.equal(o.length, n * n * 4); for (let i = 0; i < o.length; i += 4) assert.deepEqual([...o.slice(i, i + 4)], [30, 215, 96, 255]); }
});
test('see-through pixels do not darken the edge of an icon', () => {
  const o = resample(fill(96, 96, x => x < 47 ? [255, 255, 255, 255] : [0, 0, 0, 0]), 96, 96, 42, 42);
  for (let i = 0; i < o.length; i += 4) if (o[i + 3] > 8) assert.ok(o[i] >= 250, `edge went to ${o[i]}`);
});
test('an icon always covers a whole number of screen pixels', () => {
  for (const d of [1, 1.25, 1.5, 1.75, 2]) for (const z of [1, 1.013, 1.2, 1.34]) { const f = fitSize(z, d); assert.equal(Math.round(f.px), f.px); assert.ok(Math.abs(42 * d * f.z - f.px) < 1e-9); }
  assert.deepEqual(fitSize(1, 1), { px: 42, z: 1 });
});
test('the picture asked for is never smaller than the biggest hover', () => {
  assert.equal(askSize(1), 96); assert.equal(askSize(1.5), 96);
  for (const d of [1, 1.25, 1.5, 1.75, 2, 3]) assert.ok(askSize(d) >= fitSize(1.34, d).px);
});
