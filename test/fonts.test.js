const t = require('node:test'), a = require('node:assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), src = fs.readFileSync(path.join(root, 'ui/shared.js'), 'utf8');
const FONTS = new Function(`return ${src.match(/const FONTS = (\{[\s\S]*?\n\});/)[1]}`)();
t('every font on offer ships with Vigil and is credited', () => {
  const credits = fs.readFileSync(path.join(root, 'THIRD-PARTY.md'), 'utf8');
  for (const [name, file] of Object.values(FONTS)) { a.equal(fs.readFileSync(path.join(root, `assets/fonts/${file}.woff2`)).toString('latin1', 0, 4), 'wOF2'); a.ok(credits.includes(name), name); }
});
t('every font file has its licence beside it', () => {
  const kept = fs.readdirSync(path.join(root, 'licenses')).filter(f => f.endsWith('-OFL.txt')), alias = { bebas: 'bebas-neue', instrument: 'instrument-sans', metal: 'metal-mania', mono: 'space-mono', monob: 'space-mono', pirata: 'pirata-one' };
  for (const f of fs.readdirSync(path.join(root, 'assets/fonts'))) { const n = f.replace('.woff2', ''); a.ok(kept.includes(`${alias[n] || n}-OFL.txt`), n); }
});
