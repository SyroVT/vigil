const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path'), { createHash } = require('crypto');
const { Updater, compare, gitHash, notes } = require('../lib/update'), { next } = require('../build/version');

const json = o => JSON.stringify(o), SHIPS = ['package.json', 'main.js', 'lib', 'native'];
const lock = v => json({ packages: { 'node_modules/electron': { version: v } } });
const OLD = { 'package.json': json({ version: '1.5.0', ships: SHIPS }), 'main.js': 'old', 'lib/a.js': 'same', 'lib/gone.js': 'bye', 'native/helper.exe': 'old exe' };
const NEW = { 'package.json': json({ version: '1.5.1', ships: [...SHIPS, 'extra'] }), 'package-lock.json': lock('45.0.0'), 'main.js': 'new', 'lib/a.js': 'same', 'lib/b/c d.js': 'added', 'native/helper.exe': 'new exe', 'native/Helper.cs': 'source', 'extra/x.txt': 'x', 'README.md': 'not shipped' };
function setup(t, { files = NEW, tag = 'v1.5.1', assets = [], bad, status } = {}) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'vigil-')), root = path.join(base, 'app'), asked = []; t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  for (const [p, s] of Object.entries({ ...OLD, 'personal.json': '{"mine":1}' })) { fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true }); fs.writeFileSync(path.join(root, p), s); }
  const fetch = async u => {
    asked.push(u); if (status) return new Response('', { status });
    if (u.endsWith('/releases/latest')) return new Response(json({ tag_name: tag, body: '* Better dock by @someone in https://github.com/x/y/pull/1\n**Full Changelog**: https://x', assets }));
    if (u.includes('/git/trees/')) return new Response(json({ truncated: false, tree: Object.entries(files).map(([p, s]) => ({ path: p, type: 'blob', mode: '100644', size: s.length, sha: gitHash(Buffer.from(s)) })) }));
    if (u.startsWith('https://dl/')) return new Response('installer');
    const p = decodeURIComponent(u.split(`/${tag}/`)[1]); return new Response(p === bad ? 'cut' : files[p]);
  };
  const read = () => { const o = {}; (function walk(d) { for (const f of fs.readdirSync(path.join(root, d))) { const p = path.posix.join(d, f); fs.statSync(path.join(root, p)).isDirectory() ? walk(p) : o[p] = fs.readFileSync(path.join(root, p), 'utf8'); } })('.'); return o; };
  return { u: new Updater({ root, electron: '45.0.0', temp: base, fetch }), root, asked, read };
}

test('versions sort the way people expect, with test builds before the real one', () => {
  assert.ok(compare('v1.5.0', '1.4.9') > 0); assert.ok(compare('1.10.0', '1.9.0') > 0); assert.equal(compare('v1.5.0', '1.5.0'), 0);
  assert.ok(compare('1.5.0', '1.5.0-test.3') > 0); assert.ok(compare('1.5.0-test.10', '1.5.0-test.9') > 0); assert.ok(compare('1.4.0', '1.5.0-test.1') < 0);
});
test('a release takes the version in package.json once, then counts up', () => {
  assert.equal(next('1.5.0', []), '1.5.0'); assert.equal(next('1.5.0', ['v1.5.0', 'v1.5.9', 'v1.5.10', 'other']), '1.5.11'); assert.equal(next('1.6.0', ['v1.5.3']), '1.6.0'); assert.equal(next('1.6.0-test.1', ['v1.5.3']), '1.6.0');
});
test('git names a file the same way Vigil does', () => assert.equal(gitHash(Buffer.from('hello\n')), 'ce013625030ba8dba906f756967f9e9ca394464a'));
test('release notes keep only the titles', () => assert.deepEqual(notes("## What's Changed\n* Two monitors by @a in https://github.com/x/y/pull/1\n* Fonts\n\n## New Contributors\n* @a made their first contribution in https://x\n**Full Changelog**: https://x"), ['Two monitors', 'Fonts']));
test('an update fetches only what changed and leaves your own settings', async t => {
  const { u, asked, read, root } = setup(t); const s = await u.check();
  assert.equal(s.state, 'ready'); assert.equal(s.version, '1.5.1'); assert.equal(s.files, 6); assert.deepEqual(s.notes, ['Better dock']);
  assert.equal(await u.install(), 'restart');
  const { 'package-lock.json': a, 'native/Helper.cs': b, 'README.md': c, ...want } = NEW; assert.deepEqual(read(), { ...want, 'personal.json': '{"mine":1}' });
  assert.ok(!asked.some(x => /a\.js$|README|Helper\.cs/.test(x))); u.tidy(); assert.deepEqual(fs.readdirSync(path.dirname(root)), ['app']);
});
test('a file that arrives damaged changes nothing', async t => { const { u, read } = setup(t, { bad: 'main.js' }), was = read(); await u.check(); await assert.rejects(u.install(), /did not arrive whole/); assert.deepEqual(read(), was); assert.equal(u.state.state, 'error'); });
test('if a file cannot be swapped, everything goes back', async t => {
  const { u, read } = setup(t), was = read(), real = fs.renameSync; await u.check();
  let n = 0; fs.renameSync = (a, b) => { if (++n === 7) throw Object.assign(new Error('busy'), { code: 'EBUSY' }); return real(a, b); };
  try { await assert.rejects(u.install(), /nothing was changed/); } finally { fs.renameSync = real; } assert.deepEqual(read(), was);
});
test('the same or an older release is not offered', async t => { for (const tag of ['v1.5.0', 'v1.4.0']) assert.equal((await setup(t, { tag }).u.check()).state, 'current'); });
test('no release yet is up to date, and a GitHub fault is said plainly', async t => { assert.equal((await setup(t, { status: 404 }).u.check()).state, 'current'); const s = await setup(t, { status: 403 }).u.check(); assert.equal(s.state, 'error'); assert.match(s.error, /busy/); });
test('a newer Electron fetches the installer and checks it', async t => {
  const files = { ...NEW, 'package-lock.json': lock('46.0.0') }, asset = d => [{ name: 'Vigil-Setup.exe', size: 9, digest: 'sha256:' + d, browser_download_url: 'https://dl/x' }];
  const good = setup(t, { files, assets: asset(createHash('sha256').update('installer').digest('hex')) }), was = good.read(); assert.equal((await good.u.check()).full, true);
  const r = await good.u.install(); assert.equal(fs.readFileSync(r.setup, 'utf8'), 'installer'); assert.deepEqual(good.read(), was);
  const bad = setup(t, { files, assets: asset('0'.repeat(64)) }); await bad.u.check(); await assert.rejects(bad.u.install(), /did not arrive whole/);
  const none = setup(t, { files }); await none.u.check(); await assert.rejects(none.u.install(), /full installer/);
});
test('everything Vigil ships is in the repository', () => { const root = path.join(__dirname, '..'); for (const s of require('../package.json').ships) assert.ok(fs.existsSync(path.join(root, s)), s); });
