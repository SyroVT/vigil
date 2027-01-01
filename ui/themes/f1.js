/* Formula 1. One look per 2027 team, told by its colours and its kind of circuit. No logos, sponsors or real photographs.
   The cars, wings, tyres, start lights and kerbs in assets/f1 are rendered from a 3D model made for Vigil. */
(() => {
  const F = '../assets/f1/', img = (n, x, y, w, h, more = '') => `<image href="${F}${n}.webp" x="${x}" y="${y}" width="${w}" height="${h}" ${more}/>`;
  let n = 0; const uid = () => 'f' + (++n) + Math.random().toString(36).slice(2, 5);
  /* tint and accent colour the windows, c1 and c2 the card. a, b, c are the paint. tyre is the compound on the picture ring.
     at is where the floor meets the road in the wallpaper, as a share of the screen: the sparks start there. */
  const TEAM = {
    ferrari:     { name: 'Ferrari',      a: '#d1000c', b: '#0b0b0c', c: '#ffd400', tint: '#26070a', accent: '#ff4438', c1: '#8f0610', c2: '#1d0508', tyre: 'soft',   fx: 'f1sparks', at: [.46, .76] },
    redbull:     { name: 'Red Bull',     a: '#0f1c4d', b: '#e2001a', c: '#ffc906', tint: '#0b1230', accent: '#ffc906', c1: '#16255f', c2: '#090e24', tyre: 'medium', fx: 'f1sparks', at: [.50, .78] },
    mercedes:    { name: 'Mercedes',     a: '#c3c9cd', b: '#0a0c0d', c: '#00d7bd', tint: '#0b1517', accent: '#2fe6cf', c1: '#2a3438', c2: '#070b0c', tyre: 'hard',   fx: 'rain' },
    mclaren:     { name: 'McLaren',      a: '#ff7a00', b: '#111214', c: '#47c7fc', tint: '#24140a', accent: '#ff8f1f', c1: '#b4540a', c2: '#17110d', tyre: 'medium', fx: 'f1dust' },
    aston:       { name: 'Aston Martin', a: '#00594d', b: '#00302a', c: '#cfe600', tint: '#06211d', accent: '#d3ea1c', c1: '#0b5a4e', c2: '#041613', tyre: 'medium', fx: 'rain' },
    williams:    { name: 'Williams',     a: '#0f43d6', b: '#ffffff', c: '#6fc8ff', tint: '#081434', accent: '#7accff', c1: '#143fae', c2: '#070f28', tyre: 'hard',   fx: 'f1sparks', at: [.52, .80] },
    alpine:      { name: 'Alpine',       a: '#0068d0', b: '#ff7fb8', c: '#ff7fb8', tint: '#22142b', accent: '#ff93c4', c1: '#0d5cb0', c2: '#3a1531', tyre: 'medium', fx: 'none' },
    racingbulls: { name: 'Racing Bulls', a: '#eef1f6', b: '#1534cc', c: '#e4002b', tint: '#0a1338', accent: '#8aa6ff', c1: '#1d3ec8', c2: '#0a1235', tyre: 'medium', fx: 'none' },
    audi:        { name: 'Audi',         a: '#a6a7a5', b: '#0c0c0d', c: '#f0142f', tint: '#1c0c0e', accent: '#ff4a54', c1: '#59595c', c2: '#16080a', tyre: 'soft',   fx: 'f1dust' },
    haas:        { name: 'Haas',         a: '#f1f1f0', b: '#0c0c0e', c: '#e0091f', tint: '#1b0f10', accent: '#ff5247', c1: '#8d1219', c2: '#130c0d', tyre: 'soft',   fx: 'f1sparks', at: [.60, .80] },
    cadillac:    { name: 'Cadillac',     a: '#f0f0ee', b: '#0a0a0b', c: '#a9adb2', tint: '#15130f', accent: '#ffd27a', c1: '#4b463c', c2: '#0b0a09', tyre: 'hard',   fx: 'f1sparks', at: [.62, .84] },
  };
  const teamOf = look => TEAM[(look && look.team) || 'ferrari'], idOf = look => (look && look.team) || 'ferrari';

  // The five red lights. They are off until the start sequence at the bottom of this file runs.
  const LAMPS = [593.5, 687, 780, 873, 966].flatMap((x, i) => [82, 132].map(y => [x / 2, y / 2, i]));
  function gantry(w, h) {
    const id = uid(), y = (h > 94 ? 64 : 71) - 80, x = (w - 780) / 2;
    return art(w, h, `<defs><radialGradient id="${id}l" cx=".45" cy=".38" r=".62"><stop stop-color="#ffd9cf"/><stop offset=".22" stop-color="#ff5a45"/><stop offset=".62" stop-color="#f3140f"/><stop offset="1" stop-color="#8f0307"/></radialGradient><radialGradient id="${id}g"><stop stop-color="#ff2a1c" stop-opacity=".62"/><stop offset="1" stop-color="#ff1a10" stop-opacity="0"/></radialGradient></defs>
      <g transform="translate(${x} ${y})">${img('gantry', 0, 0, 780, 96)}${LAMPS.map(([u, v, i]) => `<g class="lamp" style="--i:${i}"><circle cx="${u}" cy="${v}" r="25" fill="url(#${id}g)"/><circle cx="${u}" cy="${v}" r="8.700" fill="url(#${id}l)"/></g>`).join('')}</g>`, 'gantry');
  }
  // The card wears the car: the rear wing stands on its top edge and the front wing hangs under it.
  function wings(w, h, { flip, band, look }) {
    if (band) return gantry(w, h);
    const id = uid(), k = idOf(look);
    if (!flip) { const y = 35; return art(w, h, `<defs><clipPath id="${id}"><path d="M-30 -80H${w + 30}V${y}H-30Z"/></clipPath></defs><g clip-path="url(#${id})">${img(k + '-rear', w / 2 - 175, y - 78, 350, 163.300)}</g>`, 'wing'); }
    const y = h - 36; return art(w, h, `<defs><clipPath id="${id}"><path d="M-30 ${y - 3}H${w + 30}V${h + 60}H-30Z"/></clipPath></defs><ellipse cx="${w / 2}" cy="${y + 50}" rx="${w * .46}" ry="5" fill="#000" opacity=".35"/><g clip-path="url(#${id})">${img(k + '-front', w / 2 - 172, y - 38, 344, 99.400)}</g>`, 'wing');
  }
  // Woven carbon: two tones of twill with a soft sheen over it.
  const weave = id => `<pattern id="${id}w" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#0c0d0f"/><path d="M0 0H4V2H0ZM2 2H6V4H2ZM4 4H8V6H4ZM6 6H8V8H6ZM0 6H2V8H0Z" fill="#1f2226"/><path d="M0 0H4V.5H0ZM2 2H6V2.500H2ZM4 4H8V4.500H4ZM6 6H8V6.500H6ZM0 6H2V6.500H0Z" fill="#33373d"/></pattern><linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".02"/><stop offset=".45" stop-color="#fff" stop-opacity=".16"/><stop offset=".6" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>`;
  function plate(look) {
    const id = uid(), t = teamOf(look);
    return art(300, 96, `<defs>${weave(id)}</defs><rect width="300" height="96" fill="url(#${id}w)"/><rect width="300" height="96" fill="url(#${id}s)"/><path d="M206 96L260 0H282L228 96Z" fill="${t.a}"/><path d="M232 96L286 0H293L239 96Z" fill="${t.c}"/><path d="M243 96L297 0H300L246 96Z" fill="${t.b}"/>`);
  }
  // A race tyre round the picture, in the compound that suits the team.
  const tyre = look => art(130, 130, `<circle cx="66.500" cy="68" r="59" fill="#000" opacity=".35"/>${img('tyre-' + teamOf(look).tyre, 0, 0, 130, 130)}`, 'tyre');
  // Card banners: the team's flag in the wind, the start lights counting up, or the wet road by the team's kerb. The car stays on the wallpaper.
  const ban = inner => { const e = document.createElement('div'); e.className = 'f1ban'; e.innerHTML = inner; return e; }, pic = (n, cls = '', i = 0) => `<i class="${cls}" style="--i:${i};background-image:url('../assets/f1/${n}.webp')"></i>`;
  const flags = look => ban(pic(idOf(look) + '-flags', 'loop')), track = look => ban(pic(idOf(look) + '-track')), lights = () => ban([0, 1, 2, 3, 4, 5].map(i => pic('lights-' + i, i ? 'lit' : '', i)).join(''));

  // Titanium sparks: skid blocks strike the road in bursts, each spark flies back, bounces and dies.
  const roll = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  function sparks(c, q, d, t, W, H) {
    const card = W < 500, every = card ? 4.2 : 6.5, len = card ? 1.3 : 2.1, at = (st && lookOn().at) || [.6, .8];
    const k = Math.floor((t + q.a) / .72), life = .45 + roll(q.a, 1) * .5, u = ((t + q.a) % .72) / life; q.y = Math.min(q.y, H); if (u > 1) return;
    const beat = Math.floor(t / every), on = t - beat * every; if (on > len * (.6 + .4 * roll(beat, 3))) return;
    const r = i => roll(q.a * 9 + k, i), s = card ? .42 : 1, x0 = card ? W * .92 : W * at[0], y0 = card ? H * .86 : H * at[1], vx = -(260 + 620 * r(1)) * s, vy = -(40 + 330 * r(2) * r(2)) * s, g = 760 * s, T = u * life;
    let y = y0 + vy * T + g * T * T / 2, x = x0 + (r(4) - .3) * 60 * s + vx * T, w = vy + g * T; const floor = y0 + r(5) * 26 * s; if (y > floor) { y = floor - (y - floor) * .45; w = -w * .4; }
    const f = 1 - u, L = (.018 + .02 * r(6)); c.lineCap = 'round'; c.strokeStyle = `rgba(255,${170 + 70 * f | 0},${70 + 130 * f * f | 0},${Math.min(1, f * 1.5)})`; c.lineWidth = (.7 + 1.3 * q.z) * (card ? .8 : 1.25); c.beginPath(); c.moveTo(x, y); c.lineTo(x - vx * L, y - w * L); c.stroke();
  }
  // Fine sand or grit streaming low across the road.
  function dust(c, q, d, t, W, H) {
    const card = W < 500; q.x -= (card ? 120 : 420) * q.z * d; q.y = H * (.70 + .28 * q.a / 6.28) + Math.sin(t * 1.3 + q.a * 5) * 9; if (q.x < -30) q.x = W + 20; const o = .1 + .26 * q.z * (.5 + .5 * Math.sin(t * .8 + q.a)); c.fillStyle = `rgba(255,206,150,${o})`; c.beginPath(); c.ellipse(q.x, q.y, (card ? 5 : 13) * q.z, .9 * q.z, -.05, 0, 7); c.fill();
  }

  // The dock's own strip of track: carbon behind the icons and a worn kerb along the bottom.
  function kerb(w, h, look) {
    const id = uid(), t = teamOf(look), k = 9; w += 80; const tw = 520 / 28 * k;
    return art(w, h, `<defs>${weave(id)}<pattern id="${id}k" width="${tw}" height="${k}" patternUnits="userSpaceOnUse" patternTransform="translate(0 ${h - k})">${img(idOf(look) + '-kerb', 0, 0, tw, k, 'preserveAspectRatio="none"')}</pattern></defs><g><rect width="${w}" height="${h}" fill="url(#${id}w)" opacity=".62"/><rect width="${w}" height="${h}" fill="url(#${id}s)"/><rect width="${w}" height="1.500" fill="${t.c}" opacity=".8"/><rect y="${h - k - 1}" width="${w}" height="1" fill="#000" opacity=".6"/><rect y="${h - k}" width="${w}" height="${k}" fill="url(#${id}k)"/></g>`);
  }

  // The car on the dock. It never walks: it launches off one end and comes back in from the other.
  const COATS = Object.fromEntries(Object.entries(TEAM).map(([k, t]) => [k, [t.a, t.b, t.c, t.name]]));
  function car(coat) {
    const k = TEAM[coat] ? coat : 'ferrari', id = uid(), puff = (x, y, r, i) => `<circle class="puff" style="--i:${i}" cx="${x}" cy="${y}" r="${r}" fill="url(#${id}p)"/>`;
    return `<svg viewBox="0 0 192 60" class="racer" aria-hidden="true"><defs><radialGradient id="${id}p"><stop stop-color="#e9e6e2" stop-opacity=".75"/><stop offset=".5" stop-color="#d3cfca" stop-opacity=".34"/><stop offset="1" stop-color="#c8c4bf" stop-opacity="0"/></radialGradient><radialGradient id="${id}r"><stop stop-color="#ff3b2e"/><stop offset=".35" stop-color="#ff1a10" stop-opacity=".7"/><stop offset="1" stop-color="#ff1a10" stop-opacity="0"/></radialGradient></defs>
    <g class="run"><ellipse class="shade" cx="88" cy="57" rx="84" ry="2.600" fill="#000" opacity=".5"/><g class="puffs">${puff(152, 48, 15, 0)}${puff(164, 42, 19, 1)}${puff(176, 46, 17, 2)}${puff(170, 32, 20, 3)}</g>
    <g class="body">${img(k + '-park', 0, 4, 192, 52.800, 'class="still"')}${img(k + '-drive', 0, 4, 192, 52.800, 'class="fast"')}<circle class="rainlight" cx="175" cy="39.500" r="7" fill="url(#${id}r)"/></g></g>
    <g class="zz" fill="var(--accent)" font-family="Barlow" font-weight="800" font-style="italic"><text x="78" y="8" font-size="12">z</text><text x="88" y="0" font-size="9">z</text></g></svg>`;
  }

  // One start light for the habits, lit when it is done.
  const mark = { on: `<circle cx="20" cy="13" r="12" fill="#0a0a0b" stroke="var(--k)" stroke-width="1.200"/><circle cx="20" cy="13" r="8.600" fill="var(--accent)"/><ellipse cx="17.500" cy="9.800" rx="4" ry="2.600" fill="#fff" opacity=".6"/>`, off: `<circle cx="20" cy="13" r="12" fill="#0a0a0b" opacity=".7" stroke="none"/><circle cx="20" cy="13" r="8.600" fill="#2a2b2e" opacity=".9" stroke="none"/><path d="M12.500 9.500A8.600 8.600 0 0 1 27.500 9.500" fill="none" stroke="#6b6e74" stroke-width="1.200" opacity=".7"/>` };

  theme({
    id: 'f1', name: 'Formula 1', about: 'Pick a team. The wallpaper, your card and the dock change with it, the five red lights hang over the top bar, and the car lives on your dock. Pick any other look to get your own card back. Not connected to Formula 1 or any team.',
    looks: Object.fromEntries(Object.entries(TEAM).map(([k, t]) => ['f1' + k, { name: t.name, team: k, dark: 1, art: `f1-${k}.jpg`, fx: t.fx, at: t.at, tint: t.tint, accent: t.accent, smoke: 'transparent', font: 'Barlow', mark, band: 'f1wings',
      wear: { me: { bannerArt: 'f1flags', c1: t.c1, c2: t.c2, plate: 'f1carbon', deco: 'f1tyre', frame: 'f1wings', font: 'barlow', fill: 'solid', n1: '#ffffff', effect: 'f1sparks' }, pet: { kind: 'racer', coat: k, name: 'Box box' }, trim: 'f1kerb' } }])),
    banner: { f1flags: { name: 'Waving flags', draw: flags }, f1lights: { name: 'Start lights', draw: lights }, f1track: { name: 'Track and kerb', draw: track } },
    deco: { f1tyre: { name: 'Race tyre', draw: tyre } },
    plate: { f1carbon: { name: 'Carbon and stripe', draw: plate } },
    frame: { f1wings: { name: 'Front and rear wing', draw: wings } },
    effect: { f1sparks: { name: 'Titanium sparks', icon: 'zap', n: 26, wide: 64, draw: sparks }, f1dust: { name: 'Track dust', icon: 'wind', n: 14, wide: 60, draw: dust } },
    trim: { f1kerb: { name: 'Carbon and kerb', draw: kerb } },
    pet: { racer: { name: 'Race car', about: 'Parked on your dock. Launches off one end and comes back in from the other, bounces on its springs to music, flashes its rain light when someone calls, and sleeps late at night. Click it for a burnout.', coats: COATS, svg: car, w: 172, h: 50, hides: true, fidget: ['steer', 'rev'] } },
    font: { barlow: ['Barlow', 800, .98] },
    css: `@font-face { font-family: Barlow; src: url(../assets/fonts/barlow.woff2); font-weight: 800; font-style: normal; }
.f1ban { position: absolute; inset: 0; overflow: hidden; container-type: size; }
.f1ban i { position: absolute; left: 50%; top: 50%; width: max(100cqw, 174.420cqh); aspect-ratio: 600/344; translate: -50% -50%; background: 0 0/100% auto no-repeat; }
.f1ban .loop { animation: f1wave 2.6s steps(40, jump-none) infinite; } @keyframes f1wave { to { background-position: 0 100%; } }
.f1ban .lit { opacity: 0; animation: 9s infinite; }
${[1, 2, 3, 4, 5].map(i => `.f1ban .lit:nth-child(${i + 1}) { animation-name: f1lit${i}; } @keyframes f1lit${i} { 0%, ${i * 9}% { opacity: 0; } ${i * 9 + .6}%, 72% { opacity: 1; } 72.600%, 100% { opacity: 0; } }`).join('\n')}
/* The lights */
.gantry .lamp { opacity: 0; } .gantry.go .lamp { opacity: 1; transition: opacity .06s calc(var(--i) * .8s); }
/* The car */
.racer { display: block; width: 100%; overflow: visible; } .racer .fast, .racer .rainlight, .racer .zz, .racer .puffs { opacity: 0; } .racer .run, .racer .body { will-change: auto; }
#pet[data-kind=racer] { filter: none; bottom: 75px; } .racer .run { animation: f1in .85s cubic-bezier(.08,.75,.25,1); }
@keyframes f1in { from { transform: translateX(760px); } to { transform: none; } } .duck .racer .run { animation: none; transform: translateX(-1100px); transition: transform .52s cubic-bezier(.65,0,.95,.6); }
.duck .racer .fast { opacity: 1; } .duck .racer .still { opacity: 0; } .racer .fast { animation: f1spin .85s; } @keyframes f1spin { 0%, 80% { opacity: 1; } 100% { opacity: 0; } }
.duck .racer .rainlight, .alert .racer .rainlight { animation: f1rain .24s steps(2, jump-none) infinite; } @keyframes f1rain { from { opacity: 1; } to { opacity: .1; } }
.music .racer .body { animation: f1hop .52s ease-in-out infinite alternate; } @keyframes f1hop { from { transform: translateY(.6px); } to { transform: translateY(-1.800px) rotate(.35deg); } } .racer .body { transform-origin: 96px 56px; }
.alert .racer .body { animation: f1shake .09s linear infinite alternate; } @keyframes f1shake { from { transform: translate(-.7px, 0); } to { transform: translate(.7px, -.5px); } }
.racer.rev .body { animation: f1shake .07s linear 14 alternate; } .racer.steer .body { transform: rotate(-.7deg); transition: transform .3s; }
.sleep .racer .body { filter: brightness(.55) saturate(.8); } .sleep .racer .zz { opacity: .9; } .sleep .racer .rainlight { animation: f1blink 3.6s steps(1) infinite; } @keyframes f1blink { 0%, 88% { opacity: 0; } 89%, 100% { opacity: .8; } }
.happy .racer .fast, .happy .racer .puffs { opacity: 1; } .happy .racer .still { opacity: 0; } .happy .racer .fast { animation: none; } .happy .racer .body { animation: f1shake .06s linear infinite alternate; } .racer .puff { transform-box: fill-box; transform-origin: 20% 80%; } .happy .racer .puff { animation: f1puff .9s calc(var(--i) * .11s) ease-out infinite; } @keyframes f1puff { from { transform: scale(.2); opacity: .9; } to { transform: translate(34px, -16px) scale(1.7); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .racer .run, .racer .fast, .f1ban i { animation: none; } }
/* Machined corners and team lettering for the whole set */
.t-f1 { --k: #050506; --drop: 0 0 0 1.5px rgba(0,0,0,.85), 0 10px 24px -8px rgba(0,0,0,.6); }
.t-f1 .w { border-radius: 9px; } .t-f1 #dock { border-radius: 13px; box-shadow: 0 0 0 1.5px rgba(0,0,0,.9), 0 10px 26px -8px rgba(0,0,0,.7); padding-bottom: 15px; } .t-f1 #trim { overflow: hidden; border-radius: 13px; } .t-f1 .profile .rows, .t-f1 .cnt { border-radius: 7px; }
.t-f1 .clock .t { font-size: 118px; font-weight: 800; line-height: .86; letter-spacing: -.01em; } .t-f1 .show, .t-f1 h1, .t-f1 #side .name { font-weight: 800; } .t-f1 .clock .t, .t-f1 .clock .d { text-shadow: 0 2px 18px rgba(0,0,0,.55), 0 1px 3px rgba(0,0,0,.5); }
.t-f1 .t.front .live i { background: var(--accent); }`,
  });
  // The lights run the start each time the top bar or Start appears: five on, a held breath, and out.
  let stop, seen = false; const start = () => { const e = document.querySelector('.gantry'); if (!e) return; clearTimeout(stop); e.classList.remove('go'); e.getBoundingClientRect(); e.classList.add('go'); stop = setTimeout(() => e.classList.remove('go'), 4600 + Math.random() * 1600); };
  if (typeof document !== 'undefined') addEventListener('DOMContentLoaded', () => {
    const ink = document.getElementById('ink'); if (!ink) return;
    new MutationObserver(() => { const on = ink.classList.contains('on'); if (on && !seen) start(); seen = on; }).observe(ink, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !document.getElementById('isle')) start(); });
  });
})();
