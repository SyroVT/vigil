/* Themes. A look is a wallpaper and its colours; a theme is a look that also dresses the card, the dock and the pet.
   Each theme is one file in ui/themes that calls theme({ ... }) once. Loaded on every page, straight after scenes.js. */
const THEME_FILES = [
  'pets', 'japan',
];
const ADD = { sets: [], plate: {}, deco: {}, frame: {}, effect: {}, banner: {}, trim: {}, pet: {}, font: {} };
/* theme({
     id, name,                       the group on the Looks page. The page root gets the classes t-<id> and l-<look>.
     css,                            styles for every page. Start each rule with .t-<id> or .l-<look>.
                                     body gets .still while nobody can see the page; stop anything that loops
     looks: { id: {                  the same fields as LOOKS in scenes.js, plus:
       wall(c, w, h, rnd),           paints the wallpaper on a canvas, in place of `art` (a 2560x1440 file in assets/art)
       live,                         small flipbooks laid over `art`, see flips() below. They play when their svg gets the class go
       hum,                          the sound wave's colour, the accent if left out
       font,                         the big lettering, a font-family you declare in css
       mark: { on, off },            replaces the little eye that counts things. SVG on a 40 x 26 page.
       band,                         the frame that edges the top bar and Start
       wear: { me, pet, trim } } }   what the card, pet and dock change into when the look is picked
     banner: { id: { name, draw(look) } },        card banner, 300 x 172, returns an element
     deco:   { id: { name, draw(look) } },        around the picture, 130 x 130, the picture is a 78 circle in the middle
     plate:  { id: { name, draw(look) } },        behind the name, 300 x 96, fades out to the left
     frame:  { id: { name, draw(w, h, { flip, band, look }) } },  the card's top edge, its bottom edge (flip), or a `band`
                                     `hang` says how far it reaches below the card, 34 if left out
     effect: { id: { name, icon, n, wide, draw(c, q, dt, t, W, H) } },  drifts on the card (n of them) or the wallpaper (wide)
     trim:   { id: { name, draw(w, h, look), front(w, h, look) } },  on the dock, behind and in front of its icons.
                                     Redrawn when the dock changes width
     pet:    { id: { name, about, coats: { id: [..., label] }, svg(coat, look),    see the crow in pet.js
                    w, h,            its size on the dock
                    front(coat, look),   a part drawn over the dock, w x 84, with the dock's top edge at y 20
                    hides,           ducks behind the dock and pops up elsewhere, in place of walking
                    fidget: [] } },  classes put on its svg now and then
     font:   { id: [family, weight, size] } })    a name style on the card
   `look` is the look that is on, with its id, so one piece can serve many looks.
   Every draw returns an element; art() makes an SVG. The pet's svg() and front() return SVG text. Leave out what you do not need. */
function theme(t) {
  if (t.looks) ADD.sets.push(t); for (const [id, k] of Object.entries(t.looks || {})) LOOKS[id] = { id, ink: 'light', fx: 'none', smoke: 'transparent', ...k, set: t.id };
  for (const k of ['plate', 'deco', 'frame', 'effect', 'banner', 'trim', 'pet', 'font']) Object.assign(ADD[k], t[k]);
  if (t.css) document.head.append(Object.assign(document.createElement('style'), { textContent: t.css }));
}
const art = (w, h, inner, cls = '') => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); e.setAttribute('viewBox', `0 0 ${w} ${h}`); e.setAttribute('width', w); e.setAttribute('height', h); e.setAttribute('preserveAspectRatio', 'xMidYMid slice'); if (cls) e.setAttribute('class', cls); e.setAttribute('aria-hidden', 'true'); e.innerHTML = inner; return e; };
/* Parts of a painting that move, made by build/wallpapers/flip.py. parts: { name: [x, y, w, h, frames, class] } in the painting's own units.
   Each one sits hidden until it gets the class go, plays its strip once and hides again. */
const flips = (dir, parts, pace = 80) => Object.entries(parts).map(([k, [x, y, w, h, n, cls = '']]) => `<svg class="flip ${cls}" x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><image href="${dir}-${k}.webp" width="${w * n}" height="${h}" preserveAspectRatio="none" style="--n:${n};--t:${n * pace}ms"/></svg>`).join('');
const lookOn = () => LOOKS[st.cfg.look] || LOOKS.omen;
const names = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.name]));

// Everything on the card a theme may change. The name, line, picture and status are never touched.
const WORN = ['bannerArt', 'c1', 'c2', 'plate', 'deco', 'font', 'fill', 'n1', 'n2', 'effect', 'frame'];
/* What to save when a look is picked. A themed look puts its whole set on and keeps the person's own set in `plain`.
   Picking an ordinary look afterwards puts their own set back. */
function wearLook(cfg, id) {
  const w = (LOOKS[id] || {}).wear, was = (LOOKS[cfg.look] || {}).wear, p = { look: id, photo: null };
  const only = (me, worn) => Object.fromEntries(Object.entries(me || {}).filter(([k]) => WORN.includes(k) === worn));
  const mine = was && cfg.plain ? cfg.plain : { me: only(cfg.me, true), pet: cfg.pet, trim: cfg.trim || 'none' };
  if (w) return { ...p, plain: mine, me: { ...only(cfg.me, false), ...w.me }, pet: { ...mine.pet, ...w.pet, on: cfg.pet.on }, trim: w.trim || 'none' };
  if (!was || !cfg.plain) return p;
  return { ...p, plain: null, me: { ...only(cfg.me, false), ...mine.me }, pet: { ...mine.pet, on: cfg.pet.on }, trim: mine.trim };
}
if (typeof document !== 'undefined') for (const f of THEME_FILES) document.write(`<script src="themes/${f}.js"><\/script>`); else module.exports = { wearLook };
