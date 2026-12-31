/* Cats and dogs, painted like a frame from an animated film. The paintings are in assets/art: one wallpaper each, and in assets/art/pets the pieces
   cut from their pose sheets (build/wallpapers/cut.py) and the flipbooks that make an ear twitch or an eye blink (build/wallpapers/flip.py). */
const PET = (() => {
  // A paw print, 24 wide, middle at 0,0. Cats have rounder toes and no claws; dogs show theirs.
  const print = (dog, fill, more = '') => `<g fill="${fill}" ${more}><path d="${dog ? 'M0 0C5 0 9.500 5 8.500 9C7.700 12 4 11.300 0 11.300S-7.700 12 -8.500 9C-9.500 5 -5 0 0 0Z' : 'M0 0C4.500 0 9 4.200 8.600 8C8.200 11.500 4.500 10.300 2.600 10.800C1 11.300 -1 11.300 -2.600 10.800C-4.500 10.300 -8.200 11.500 -8.600 8C-9 4.200 -4.500 0 0 0Z'}"/><ellipse cx="-9.800" cy="-1.200" rx="2.900" ry="3.900" transform="rotate(-24 -9.800 -1.200)"/><ellipse cx="-3.900" cy="-6.800" rx="3" ry="4.200" transform="rotate(-8 -3.900 -6.800)"/><ellipse cx="3.900" cy="-6.800" rx="3" ry="4.200" transform="rotate(8 3.900 -6.800)"/><ellipse cx="9.800" cy="-1.200" rx="2.900" ry="3.900" transform="rotate(24 9.800 -1.200)"/>${dog ? '<path d="M-5 -11.600L-4.600 -14.500L-3.200 -11.400ZM5 -11.600L4.600 -14.500L3.200 -11.400ZM-11.500 -5.500L-12.600 -8.200L-9.800 -6.300ZM11.500 -5.500L12.600 -8.200L9.800 -6.300Z"/>' : ''}</g>`;
  const at = '../assets/art/pets/', pic = (f, x, y, w, h, more = '') => `<image href="${at}${f}.webp" x="${x}" y="${y}" width="${w}" height="${h}" ${more}/>`;
  /* Peeking over a ledge, on the frame every piece shares: 150 wide with the ledge at y 100. The strip holds 15 pictures:
     looking, five of the left ear, five of the right ear, and four of a blink. A class on the svg plays one of them. */
  const peek = who => `<svg class="peek" width="150" height="104" viewBox="0 0 150 104">${pic(who + '-peek', 0, 0, 2250, 104, 'preserveAspectRatio="none"')}</svg>`;
  return { print, pic, peek };
})();
const CATS = { black: 'Black', white: 'White', ginger: 'Ginger' }, DOGS = { puppy: 'Biscuit', cocoa: 'Cocoa' };

// ---- The one that hugs the dock. It is behind the dock, and its paws are in front.
const hugger = (kind, coats, tail) => ({
  name: kind === 'dog' ? 'Dog' : 'Cat', about: `Hugs your dock from behind and peeks over it. Bobs to music, sits up when someone calls, curls up late at night, and guards your focus time. Click for a ${kind === 'dog' ? 'pat' : 'purr'}.`,
  coats: Object.fromEntries(Object.entries(coats).map(([k, n]) => [k, ['', '', '', n]])), w: 150, h: 92, hides: true, fidget: ['blink', 'flick', 'flock', 'low', 'tilt', 'swish'],
  svg: who => `<svg viewBox="0 0 150 104" class="hug ${kind}" aria-hidden="true"><g class="ptail"><g class="wag" style="transform-origin:${tail + 12}px 100px">${PET.pic(who + '-tail', tail, 44, 60, 60)}</g></g><g class="rise"><g class="nod"><g class="phones back" ${kind === 'dog' ? 'transform="translate(0 -9)"' : ''}><path d="M39 58C36 8 114 8 111 58" fill="none" stroke="var(--k)" stroke-opacity=".5" stroke-width="7"/><path d="M39 58C36 8 114 8 111 58" fill="none" stroke="var(--accent)" stroke-width="5"/><path d="M41 44C44 18 66 19 76 19" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.600" stroke-linecap="round"/></g><g class="awake">${PET.peek(who)}</g><g class="glad">${PET.pic(who + '-glad', 0, 0, 150, 104)}</g>
      <g class="phones">${[-1, 1].map(s => `<g transform="translate(${75 + s * 38} 60)"><rect x="-6" y="-12" width="12" height="24" rx="6" fill="var(--accent)"/><rect x="-6" y="-12" width="12" height="24" rx="6" fill="#000" opacity=".12"/><rect x="${s > 0 ? -6 : 0}" y="-12" width="6" height="24" rx="3" fill="#000" opacity=".25"/><rect x="${s > 0 ? 1.500 : -4}" y="-9" width="2" height="13" rx="1" fill="#fff" opacity=".6"/></g>`).join('')}</g></g></g>
      <g class="nap"><g class="breath">${PET.pic(who + '-nap', 0, 0, 150, 104)}</g></g>
      <g class="zz" fill="var(--accent)" font-family="Mochiy, Instrument"><text x="24" y="40" font-size="15">z</text><text x="13" y="25" font-size="11">z</text></g>
      <g class="hearts">${[[20, 34, 1], [131, 28, 1.250], [112, 8, .8]].map(([x, y, z]) => `<g transform="translate(${x} ${y}) scale(${z})"><path d="M0 7C-10 0 -8 -8 -3.500 -7.500C-1 -7.200 0 -5 0 -4C0 -5 1 -7.200 3.500 -7.500C8 -8 10 0 0 7Z" fill="#ff7fa3"/><path d="M-5 -3.500C-4.500 -5.200 -3 -5.600 -2 -5" stroke="#fff" stroke-width="1.200" stroke-linecap="round" fill="none" opacity=".8"/></g>`).join('')}</g></svg>`,
  front: who => `<svg viewBox="0 0 150 84" width="150" height="84" class="hug" aria-hidden="true"><g class="mitts">${PET.pic(who + '-paws', 0, 0, 150, 40)}</g></svg>`,
});

// ---- Pieces for the card
const SKIN = { catblack: ['black', 'Black cat'], catwhite: ['white', 'White cat'], pup: ['puppy', 'Puppy'] };
const each = f => Object.fromEntries(Object.entries(SKIN).map(([k, [who, name]]) => [k, { name, ...f(who, k) }]));
// Ears cut from the painting: [width, height, root x, root y, their colour below the root]
const EAR = { black: [90, 106, 52, 80], white: [86, 106, 50, 80], puppy: [98, 148, 78, 24] }, CHARM = { black: [20.2, 33.2], white: [49.7, 37.5], puppy: [19.3, 31.8] };
// An ear with its root at x, y. side -1 is the left one.
const ear = (who, x, y, s, side, tilt = 0) => { const [w, h, rx, ry] = EAR[who]; return `<g transform="translate(${x} ${y}) scale(${-side * s} ${s}) rotate(${tilt})"><g class="ear ${who === 'puppy' ? 'flop' : ''}">${PET.pic(who + '-ear', -rx, -ry, w, h)}</g></g>`; };
const ears = (who, xl, xr, y, s, tilt) => ear(who, xl, y, s, -1, tilt) + ear(who, xr, y, s, 1, tilt);
let nth = 0; const uid = () => 'p' + (++nth) + Math.random().toString(36).slice(2, 5);
// The card itself turns into the animal: ears on top and paws over the bottom edge. On the top bar and Start somebody looks over the edge.
function cardEdge(w, h, { flip, band }, who) {
  if (band) { const y = h > 94 ? 62 : 70, s = .66; return art(w, h, `<g transform="translate(${w / 2 - 75 * s} ${y - 100 * s}) scale(${s})">${PET.peek(who)}</g><g transform="translate(${w / 2 - 75 * s} ${y - 20 * s}) scale(${s})">${PET.pic(who + '-paws', 0, 0, 150, 40)}</g>`, 'petband'); }
  const id = uid();
  // the ears come up from behind the card, and the paws hold its bottom corners
  if (!flip) return art(w, h, `<defs><clipPath id="${id}"><rect x="-40" y="-60" width="${w + 80}" height="97.500"/></clipPath></defs>${who === 'puppy' ? ears(who, 56, w - 56, 30, .74, 6) : `<g clip-path="url(#${id})">${ears(who, 62, w - 62, 41, .8, 20)}</g>`}`, 'petears');
  const e = h - 36, s = 1.500, paw = (x, at) => `<svg x="${x - 15 * s}" y="${e - 13 * s}" width="${30 * s}" height="${34 * s}" viewBox="${at} 7 30 34">${PET.pic(who + '-paws', 0, 0, 150, 40)}</svg>`;
  return art(w, h, `<defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset=".1" stop-color="#000"/><stop offset=".42" stop-color="#fff"/></linearGradient><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="${e - 13 * s}" width="${w}" height="${34 * s}"><rect x="0" y="${e - 13 * s}" width="${w}" height="${34 * s}" fill="url(#${id}g)"/></mask></defs><g mask="url(#${id})">${paw(62, 36)}${paw(w - 62, 84)}</g>`, 'petfeet');
}
// Ears round the picture, on a ring of the same fur, with the collar's own charm underneath.
const earRing = who => { const [cw, ch] = CHARM[who], id = uid();
  return art(130, 130, `<defs><mask id="${id}"><rect x="-40" y="-40" width="210" height="210" fill="#fff"/><circle cx="65" cy="65" r="39"/></mask></defs><g mask="url(#${id})">${who === 'puppy' ? '' : ears(who, 41, 89, 33, .62, 14)}</g>${PET.pic(who + '-ring', 1, 1, 128, 128)}${who === 'puppy' ? ears(who, 37, 93, 25, .5, 6) : ''}${PET.pic(who + '-charm', 65 - cw * CHS / 2, 107 - ch * CHS * .3, cw * CHS, ch * CHS)}`, 'petdeco'); };
const CHS = .68;
const steps = (x, y, n, a, gap, dog, fill, s = .6) => Array.from({ length: n }, (_, i) => { const r = a * Math.PI / 180, o = i % 2 ? 6 : -6; return `<g transform="translate(${(x + Math.cos(r) * gap * i - Math.sin(r) * o).toFixed(1)} ${(y + Math.sin(r) * gap * i + Math.cos(r) * o).toFixed(1)}) rotate(${a + 90}) scale(${s})">${PET.print(dog, fill)}</g>`; }).join('');
// Behind the name: a night sky, a blanket or a meadow, and somebody asleep on it.
const SKY = { catblack: ['#2a2350', '#5d4a8a', '#3b3164'], catwhite: ['#cfe0f5', '#ffe3d3', '#fdf3e4'], pup: ['#a9d3ea', '#ffe9b8', '#8fb65a'] };
const plateOf = (who, k) => { const id = uid(), [a, b, g] = SKY[k];
  return art(300, 96, `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><filter id="${id}b" x="-.2" y="-.4" width="1.400" height="1.800"><feGaussianBlur stdDeviation="5"/></filter></defs><rect width="300" height="96" fill="url(#${id})"/><ellipse cx="232" cy="102" rx="130" ry="24" fill="${g}" filter="url(#${id}b)"/><ellipse cx="234" cy="88" rx="46" ry="5" fill="#000" opacity=".22" filter="url(#${id}b)"/>${PET.pic(who + '-nap', 172, 6, 120, 83.200)}`); };

// ---- The paintings, with the parts of them that move. 1344 x 756.
const LIVE = {
  blackcat: { ear: [670, 130, 230, 250, 6], ear2: [925, 10, 240, 290, 6], eyes: [790, 238, 300, 200, 4, 'eyes'] },
  whitecat: { ear: [775, 65, 190, 240, 6], ear2: [990, 130, 200, 245, 6], eyes: [815, 240, 270, 190, 4, 'eyes'] },
  puppy: { ear: [585, 80, 250, 280, 6], ear2: [960, 100, 230, 370, 6], eyes: [735, 172, 280, 190, 4, 'eyes'], tail: [1125, 170, 219, 310, 10] },
};
const alive = id => [1344, 756, flips(`../assets/art/pets/live/${id}`, LIVE[id])];
// Banners, 300 x 172: the same painting closer up. The bottom third fades into the card and the picture sits low on the left, so the animal goes up on the right.
const bannerOf = (id, name, x, y, w) => ({ name, draw: () => art(300, 172, `<svg width="300" height="172" viewBox="${x} ${y} ${w} ${(w * 172 / 300).toFixed(1)}" preserveAspectRatio="xMidYMid slice"><image href="../assets/art/pets/${id}-card.webp" width="1344" height="756"/>${flips(`../assets/art/pets/live/${id}`, LIVE[id])}</svg>`) });

// ---- What walks across the card: a trail that steps, waits and fades.
const PADS = { cat: [new Path2D('M0 0C4.500 0 9 4.200 8.600 8C8.200 11.500 4.500 10.300 2.600 10.800C1 11.300 -1 11.300 -2.600 10.800C-4.500 10.300 -8.200 11.500 -8.600 8C-9 4.200 -4.500 0 0 0Z'), [[-9.8, -1.2, -.42], [-3.9, -6.8, -.14], [3.9, -6.8, .14], [9.8, -1.2, .42]]] };
function walk(c, q, d, t, W, H) {
  const n = 9, gap = 26, len = Math.ceil((W + H) / gap) + n, at = Math.floor(t * 1.7 + q.a * 20), a = -.5 + (q.z - .65) * .8, col = getComputedStyle(document.documentElement).getPropertyValue('--accent');
  for (let j = 0; j < n; j++) { const k = ((at - j) % len + len) % len; if (k > at % len) continue; const o = k % 2 ? 7 : -7, x = -20 + Math.cos(a) * gap * k - Math.sin(a) * o, y = H * (.75 + q.a / 12) + Math.sin(a) * gap * k + Math.cos(a) * o; c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2); c.scale(.72, .72); c.globalAlpha = .34 * (1 - j / n); c.fillStyle = col; c.fill(PADS.cat[0]); for (const [u, v, r] of PADS.cat[1]) { c.beginPath(); c.ellipse(u, v, 3, 4, r, 0, 7); c.fill(); } c.restore(); }
}

// Pink petals like the ones in the white cat's painting, light on one side and curling as they fall
function petal(c, q, d, t, W, H) {
  q.y += 26 * q.z * d; q.x += (12 + Math.sin(t * .7 + q.a) * 22) * d; if (q.y > H + 20) { q.y = -20; q.x = Math.random() * W; } if (q.x > W + 20) q.x = -20;
  const s = 3 + q.z * q.z * 9; c.save(); c.translate(q.x, q.y); c.rotate(t * .4 + q.a * 2); c.scale(s, s * (.35 + .65 * Math.abs(Math.cos(t * .6 + q.a)))); c.globalAlpha = .45 + q.z * .4;
  const g = c.createLinearGradient(-1, -.6, 1, .6); g.addColorStop(0, '#ffe9ec'); g.addColorStop(1, '#f6a3b4'); c.fillStyle = g; c.beginPath(); c.moveTo(-1.200, 0); c.bezierCurveTo(-.7, -.95, .7, -.9, 1.050, -.25); c.lineTo(.86, 0); c.lineTo(1.050, .25); c.bezierCurveTo(.7, .9, -.7, .95, -1.200, 0); c.fill(); c.restore();
}

const mask = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 -13 28 26">${PET.print(false, '#000')}</svg>`)}")`;
const mark = dog => ({ on: `<g transform="translate(20 13.500) scale(1.080)">${PET.print(dog, 'var(--accent)')}</g>`, off: `<g transform="translate(20 13.500) scale(1.020)" opacity=".5">${PET.print(dog, 'none', 'stroke-width="1.700"')}</g>` });
const wear = (skin, banner, c1, c2, n1, pet, extra) => ({ me: { bannerArt: banner, c1, c2, plate: 'beans', deco: skin, frame: skin, font: 'mochiy', fill: 'solid', n1, effect: 'pawprints', ...extra }, pet, trim: 'paws' });
theme({
  id: 'pets', name: 'Cats and dogs', about: 'Picking one also dresses your card and dock, and somebody moves in behind the dock. Watch the wallpaper: ears twitch and eyes blink. Pick any other look to get your own card back.',
  looks: {
    blackcat: { name: 'Black cat', dark: 1, art: 'blackcat.jpg', live: alive('blackcat'), fx: 'stars', tint: '#191634', accent: '#f79ab4', smoke: 'rgba(150,130,255,.13)', font: 'Mochiy', mark: mark(false), band: 'catblack', wear: wear('catblack', 'nightcat', '#2c2653', '#14122b', '#ffc4d6', { kind: 'cat', coat: 'black', name: 'Soot' }) },
    whitecat: { name: 'White cat', dark: 1, art: 'whitecat.jpg', live: alive('whitecat'), fx: 'pinkpetals', tint: '#fff7f0', accent: '#d9577f', smoke: 'rgba(255,205,190,.28)', ink: 'dark', font: 'Mochiy', mark: mark(false), band: 'catwhite', wear: wear('catwhite', 'yarncat', '#fff6ee', '#e3ecfa', '#c94a74', { kind: 'cat', coat: 'white', name: 'Mochi' }) },
    puppy: { name: 'Puppy', dark: 1, art: 'puppy.jpg', live: alive('puppy'), fx: 'pollen', tint: '#2c3a1c', accent: '#ffd36b', smoke: 'rgba(255,220,130,.13)', font: 'Mochiy', mark: mark(true), band: 'pup', wear: wear('pup', 'ballpup', '#4a5b2a', '#263318', '#ffe39a', { kind: 'dog', coat: 'puppy', name: 'Biscuit' }) },
  },
  banner: { nightcat: bannerOf('blackcat', 'Moonlit window', 480, 30, 864), yarncat: bannerOf('whitecat', 'Morning window', 480, 60, 864), ballpup: bannerOf('puppy', 'Sunny meadow', 400, 60, 944) },
  deco: each(who => ({ draw: () => earRing(who) })),
  frame: each(who => ({ draw: (w, h, o) => cardEdge(w, h, o, who) })),
  plate: { ...each((who, k) => ({ draw: () => plateOf(who, k) })), beans: { name: 'Paw prints', draw: () => art(300, 96, steps(168, 66, 6, -16, 25, false, 'var(--accent)', .95)) } },
  effect: { pawprints: { name: 'Paw prints', icon: 'paw-print', n: 2, wide: 4, draw: walk }, pinkpetals: { name: 'Pink petals', icon: 'flower-2', n: 9, wide: 22, draw: petal } },
  trim: { paws: { name: 'Paw prints', draw: (w, h) => art(w, h, `<g opacity=".17">${steps(12, h / 2, Math.floor((w - 8) / 27), 0, 27, false, 'var(--accent)', .82)}</g>`) } },
  pet: { cat: hugger('cat', CATS, 92), dog: hugger('dog', DOGS, 98) },
  font: { mochiy: ['Mochiy', 400, .74] },
  css: `@font-face { font-family: Mochiy; src: url(../assets/fonts/mochiy.woff2); }
/* Nothing moves until the timer below picks it. */
.peek { overflow: hidden; } .peek image { transform-box: fill-box; } .peek.b image, .blink .peek image { animation: pk-b .26s steps(4); } .peek.l image, .flick .peek image { animation: pk-l .5s steps(5); } .peek.r image, .flock .peek image { animation: pk-r .5s steps(5); }
@keyframes pk-l { from { transform: translateX(-6.6667%); } to { transform: translateX(-40%); } } @keyframes pk-r { from { transform: translateX(-40%); } to { transform: translateX(-73.3333%); } } @keyframes pk-b { from { transform: translateX(-73.3333%); } to { transform: translateX(-100%); } }
.ear.go { animation: ear .62s ease-in-out; } .ear.flop.go { animation-name: flop; } .wag.go, .swish .wag { animation: wag 1.8s ease-in-out; } .dog .wag.go, .dog.swish .wag { animation: wag .4s ease-in-out 4; } .still * { animation-play-state: paused !important; }
@keyframes ear { 0%, 48%, 100% { transform: none; } 24% { transform: rotate(-14deg); } 72% { transform: rotate(-8deg); } } @keyframes flop { 0%, 100% { transform: none; } 35% { transform: rotate(13deg); } 70% { transform: rotate(-5deg); } } @keyframes wag { 0%, 100% { transform: none; } 30% { transform: rotate(15deg); } 68% { transform: rotate(-12deg); } }
/* The dock */
#pet[data-kind=cat], #pet[data-kind=dog] { filter: drop-shadow(0 3px 7px rgba(8,5,24,.45)); clip-path: inset(-80px -60px 0 -20px); } .hug { display: block; width: 100%; overflow: visible; } #paws .mitts { filter: drop-shadow(0 2px 3px rgba(8,5,24,.5)); } .coats .hug, #side .hug { overflow: hidden; }
.hug .glad, .hug .phones, .hug .nap, .hug .zz, .hug .hearts { display: none; } .hug .rise { transition: transform .38s cubic-bezier(.3,1.45,.5,1); } .hug .nod { transition: transform .4s cubic-bezier(.3,1.3,.5,1); transform-origin: 75px 100px; } .hug .mitts { transition: transform .22s; transform-origin: 0 17px; } .hug .hearts > g { transform-box: fill-box; }
.duck .rise, .duck .ptail { transform: translateY(112px); } .hug .ptail { transition: opacity .2s; } .duck .hug .ptail { opacity: 0; } .duck .mitts { transform: scaleY(0); }
.low .rise { transform: translateY(20px); } .tilt .nod { transform: translateY(5px) rotate(-7deg); }
.sleep .hug .rise, .sleep .hug .ptail, .sleep .hug .mitts { display: none; } .sleep .hug .nap, .sleep .hug .zz { display: inline; } .sleep .hug .breath { transform-origin: 75px 101px; animation: doze 4.2s steps(26) infinite; }
.music .hug .phones { display: inline; } .music .hug .nod { animation: bob 1.05s ease-in-out infinite; } .hug .rise { transform-origin: 75px 102px; } .alert .hug .rise { transform: scale(.985, 1.090); } .alert .hug .wag { animation: wag .4s ease-in-out 5; } .alert .mitts { animation: tap .24s 8 alternate; }
.happy .hug .awake { display: none; } .happy .hug .glad, .happy .hug .hearts { display: inline; } .happy .hug .rise { transform: scale(1.010, 1.050); } .happy .hug .nod { animation: bob .5s ease-in-out 3; } .happy .hug .hearts { animation: float 1.3s ease-out both; } .happy .hug .wag { animation: wag .4s ease-in-out 3; }
@keyframes bob { 0%, 100% { transform: translateY(4px) rotate(-3.500deg); } 50% { transform: translateY(5px) rotate(4deg); } } @keyframes tap { to { transform: translateY(-4px); } } @keyframes doze { 50% { transform: scale(1.008, 1.030); } } @keyframes float { 0% { transform: translateY(18px); opacity: 0; } 30% { opacity: 1; } 100% { transform: translateY(-14px); opacity: 0; } }
/* Soft light and soft shadows for the whole set, no hard lines */
.t-pets { --k: #100c24; --drop: 0 0 0 1px rgba(255,255,255,.11), 0 14px 34px rgba(9,6,26,.42); } :root.l-whitecat { --k: #7a5f78; --ink: #4a3a4c; --ink2: rgba(74,58,76,.80); --drop: 0 0 0 1px rgba(255,255,255,.75), 0 14px 34px rgba(120,86,96,.30); } .l-puppy { --k: #1a2410; }
.t-pets .w { border-radius: 22px; } .t-pets #dock { border-radius: 24px; padding-inline: 14px; box-shadow: var(--drop); } .t-pets .b { border-radius: 13px; } .t-pets .profile { box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--accent) 60%, transparent), 0 16px 38px rgba(9,6,26,.42) !important; } .t-pets .profile .cfx { border-radius: 22px; } .t-pets .profile .ban { border-radius: 22px 22px 0 0; overflow: hidden; } .t-pets .profile .rows, .t-pets .cnt { border-radius: 14px; } .t-pets #isle { border-radius: 17px !important; } .t-pets #isle.open { border-radius: 22px !important; } .t-pets #box { border-radius: 26px; } .t-pets .app span { border-radius: 38%; } .t-pets .tick { border-radius: 6px; transform: none; } .t-pets .t.x:hover { border-radius: 16px; }
.t-pets .t .live i { width: 13px; height: 12px; border-radius: 0; background: var(--ink2); -webkit-mask: ${mask} center/contain no-repeat; mask: ${mask} center/contain no-repeat; margin-bottom: -4px; } .t-pets .t.front .live i { width: 16px; height: 14px; background: var(--accent); }
.t-pets #ink.small { transform: scale(.72) translateY(5px); } .petdeco, .petears, .petfeet, .petband { filter: drop-shadow(0 2px 4px rgba(9,6,26,.38)); }
.t-pets .clock .t { font-size: 104px; font-weight: 400; line-height: .9; text-shadow: 0 5px 22px rgba(9,6,26,.45), 0 1px 3px rgba(9,6,26,.35); } .t-pets .show, .t-pets h1, .t-pets #side .name, .t-pets .clk b, .t-pets .weather .t, .t-pets .time, .t-pets .count .n { font-weight: 400; } .t-pets .clk b { font-size: 20px; } .t-pets .weather .t { font-size: 50px; } .t-pets .time { font-size: 74px; } .t-pets h1 { font-size: 36px; } .t-pets #side .name { font-size: 26px; }
.l-puppy .clock { color: #4a3a1e; --accent: #c97f16; } .l-puppy .clock .t { text-shadow: 0 2px 16px rgba(255,248,225,.8); } .l-puppy .clock .d { text-shadow: 0 0 8px #fff3d6, 0 0 3px #fff3d6; }
.l-whitecat .clock { color: #5a4260; } .l-whitecat .clock .t { text-shadow: 0 2px 16px rgba(255,255,255,.9); } .l-whitecat .clock .d { text-shadow: 0 0 8px #fff, 0 0 3px #fff; }`,
});
// Now and then something twitches, like the blinking eyes in shared.js, so nothing runs in between.
if (typeof api !== 'undefined') { const play = (e, k) => { if (e.classList.contains(k)) return; e.classList.add(k); e.addEventListener('animationend', () => e.classList.remove(k), { once: true }); }, any = q => { const l = document.querySelectorAll(q); return l[Math.random() * l.length | 0]; };
  setInterval(() => {
    if (!st || st.quiet || document.hidden || document.body.classList.contains('still')) return;
    for (const [q, odds] of [['.flip.eyes', .42], ['.flip:not(.eyes)', .5], ['.ear', .5], ['.wag', .3], ['.peek', .55]]) { const e = Math.random() < odds && any(q); if (e) play(e, q === '.peek' ? 'bblr'[Math.random() * 4 | 0] : 'go'); }
  }, 1500); }
