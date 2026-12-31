// Makes dist/Vigil (portable) and dist/Vigil-Setup.exe from any computer. Needs: unzip, makensis.
const fs = require('fs'), path = require('path'), { execFileSync: x } = require('child_process'), R = require('resedit'), PE = require('pe-library');
const root = path.join(__dirname, '..'), dist = path.join(root, 'dist'), out = path.join(dist, 'Vigil'), v = require('../node_modules/electron/package.json').version, zip = path.join(dist, `electron-${v}.zip`);
fs.mkdirSync(dist, { recursive: true }); fs.rmSync(out, { recursive: true, force: true });
if (!fs.existsSync(zip)) x('curl', ['-fsSL', '-o', zip, `https://github.com/electron/electron/releases/download/v${v}/electron-v${v}-win32-x64.zip`], { stdio: 'inherit' });
const want = x('curl', ['-fsSL', `https://github.com/electron/electron/releases/download/v${v}/SHASUMS256.txt`]).toString().split('\n').find(l => l.includes(`electron-v${v}-win32-x64.zip`) && !l.includes('symbols')).split(' ')[0];
if (require('crypto').createHash('sha256').update(fs.readFileSync(zip)).digest('hex') !== want) throw new Error('Electron download does not match its published checksum');
x('unzip', ['-q', zip, '-d', out]); fs.renameSync(path.join(out, 'electron.exe'), path.join(out, 'Vigil.exe')); fs.rmSync(path.join(out, 'resources', 'default_app.asar'), { force: true });
for (const f of fs.readdirSync(path.join(out, 'locales'))) if (!/^en-(US|GB)\.pak$/.test(f)) fs.unlinkSync(path.join(out, 'locales', f));
const app = path.join(out, 'resources', 'app'); for (const f of ['package.json', 'main.js', 'preload.js', 'lib', 'ui', 'assets', 'native', 'LICENSE', 'THIRD-PARTY.md', 'licenses', ...(process.argv.includes('--public') || !fs.existsSync(path.join(root, 'personal.json')) ? [] : ['personal.json'])]) fs.cpSync(path.join(root, f), path.join(app, f), { recursive: true, filter: s => !/dev-scenes|Bridge\.cs$/.test(s) });
const exe = path.join(out, 'Vigil.exe'), nt = PE.NtExecutable.from(fs.readFileSync(exe)), res = PE.NtExecutableResource.from(nt), ico = R.Data.IconFile.from(fs.readFileSync(path.join(root, 'assets', 'icon.ico')));
R.Resource.IconGroupEntry.replaceIconsForResource(res.entries, 1, 1033, ico.icons.map(i => i.data)); const vi = R.Resource.VersionInfo.fromEntries(res.entries)[0]; vi.setStringValues({ lang: 1033, codepage: 1200 }, { ProductName: 'Vigil', FileDescription: 'Vigil', CompanyName: '', OriginalFilename: 'Vigil.exe', InternalName: 'Vigil', LegalCopyright: '' }); vi.outputToResourceEntries(res.entries);
res.outputResource(nt); fs.writeFileSync(exe, Buffer.from(nt.generate()));
x('makensis', ['-V2', ...(process.env.FAST ? ['-DFAST'] : []), path.join(__dirname, 'setup.nsi')], { stdio: 'inherit' }); console.log('Done', (fs.statSync(path.join(dist, 'Vigil-Setup.exe')).size / 1e6).toFixed(0) + ' MB');
