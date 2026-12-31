// Turns the drawings in this folder into the wallpapers in assets/art. Needs Playwright: npx playwright install chromium
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '../..'), only = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 2560, height: 1440 } }); p.on('pageerror', e => { console.error(e.message); process.exitCode = 1; });
  await p.setContent('<style>body{margin:0}svg{display:block}.shut,.glad,.phones{display:none}.cat .tongue{display:none}</style>');
  await p.addScriptTag({ content: "const LOOKS={},ADD={};function theme(){}const art=(w,h,i)=>{const d=document.createElement('div');d.innerHTML=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' width='${w}' height='${h}'>${i}</svg>`;return d.firstChild};" });
  for (const f of ['ui/themes/pets.js', 'build/wallpapers/pets.js']) await p.addScriptTag({ content: fs.readFileSync(path.join(root, f), 'utf8') });
  for (const k of only.length ? only : await p.evaluate(() => Object.keys(SCENE))) { await p.evaluate(k => document.body.replaceChildren(SCENE[k]()), k); await p.screenshot({ path: path.join(root, 'assets/art', `${k}.jpg`), type: 'jpeg', quality: 90 }); console.log(k); }
  await b.close();
})();
