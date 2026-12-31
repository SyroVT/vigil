// The dark looks, then ten places, painted by the graphics card once and then left alone. fx is what drifts through the air.
const LOOKS = {
  omen:    { name: 'Omen',       dark: 1, art: 'omen.jpg',    fx: 'feathers', tint: '#210b1b', accent: '#ff5a63', smoke: 'rgba(226,42,92,.20)', ink: 'light' },
  ash:     { name: 'Ash',        dark: 1, art: 'ash.jpg',     fx: 'feathers', tint: '#131316', accent: '#f4404c', smoke: 'rgba(236,230,224,.10)', ink: 'light' },
  eclipse: { name: 'Eclipse',    dark: 1, art: 'eclipse.jpg', fx: 'embers',   tint: '#19070f', accent: '#ff7350', smoke: 'rgba(222,44,44,.17)', ink: 'light' },
  shade:   { name: 'Nightshade', dark: 1, art: 'shade.jpg',   fx: 'rain',     tint: '#190c28', accent: '#c08bff', smoke: 'rgba(150,84,226,.20)', ink: 'light' },
  karoo:     { name: 'Karoo night',      top: '#070b24', mid: '#1c2a5e', low: '#6d5f94', sun: [.72, .70], sunC: '#e9e6ff', sunR: .022, cloud: .12, cloudC: '#3a4580', stars: 1, land: ['#38406f', '#232a52', '#0f1430'], rough: .55, fg: 'windpump', fx: 'stars', tint: '#141a3a', accent: '#f0b46a', ink: 'light' },
  jacaranda: { name: 'Jacaranda street', top: '#5b4a8f', mid: '#a583c4', low: '#f3c9cf', sun: [.30, .42], sunC: '#fff0e0', sunR: .05, cloud: .45, cloudC: '#d9b4dc', stars: 0, land: ['#8d74b4', '#6b5597', '#3d2f63'], rough: .3, fg: 'jacaranda', fx: 'petals', tint: '#34264f', accent: '#ffb7d0', ink: 'light' },
  storm:     { name: 'Highveld storm',   top: '#141a24', mid: '#5b5f66', low: '#f0b25c', sun: [.66, .40], sunC: '#ffd27a', sunR: .03, cloud: 1.15, cloudC: '#2a3441', stars: 0, land: ['#8a6a3c', '#54432b', '#231c13'], rough: .1, fg: 'grass', fx: 'rain', tint: '#20272c', accent: '#f2c063', ink: 'light' },
  fog:       { name: 'Cape fog',         top: '#6f8c93', mid: '#a9bcba', low: '#e2dfd0', sun: [.25, .55], sunC: '#fffbe8', sunR: .035, cloud: .5, cloudC: '#dfe5e0', stars: 0, land: ['#55767f', '#4a6a72', '#1f3c43'], rough: .25, table: 1, haze: .62, fg: 'reeds', fx: 'fog', tint: '#17353c', accent: '#ffd9a8', ink: 'light' },
  ember:     { name: 'Bushveld ember',   top: '#3a1424', mid: '#a8352c', low: '#f79b45', sun: [.58, .33], sunC: '#ffe3a0', sunR: .085, cloud: .4, cloudC: '#d1523a', stars: 0, land: ['#a13a2a', '#5f1f22', '#1c0b10'], rough: .12, fg: 'acacia', fx: 'embers', tint: '#35121a', accent: '#ffb15c', ink: 'light' },
  berg:      { name: 'Berg snow',        top: '#3f6394', mid: '#8fb0d2', low: '#eaeef4', sun: [.78, .60], sunC: '#ffffff', sunR: .03, cloud: .5, cloudC: '#f2f5fa', stars: 0, land: ['#a9bfdb', '#c9d9ec', '#eef4fb'], rough: .9, snow: 1, fg: 'pines', fx: 'snow', tint: '#1d3557', accent: '#b9e3ff', ink: 'light' },
  seapoint:  { name: 'Sea Point dusk',   top: '#34336b', mid: '#c0618a', low: '#ffbd84', sun: [.44, .37], sunC: '#fff1c4', sunR: .05, cloud: .6, cloudC: '#e98391', stars: .1, land: ['#7c4a7c', '#4a315f', '#1d1735'], rough: .3, sea: .30, fg: 'promenade', fx: 'none', tint: '#33203f', accent: '#ffc58f', ink: 'light' },
  jozi:      { name: 'Jozi lights',      top: '#0b0a1f', mid: '#33225c', low: '#a3497d', sun: [.20, .74], sunC: '#f8e6ff', sunR: .018, cloud: .7, cloudC: '#4a2f6d', stars: .3, land: ['#2b1e4d', '#1a1335', '#0b0819'], rough: .1, fg: 'city', fx: 'rain', tint: '#1b1433', accent: '#7fe0e6', ink: 'light' },
  namaqua:   { name: 'Namaqua bloom',    top: '#6fb6dc', mid: '#b7dcea', low: '#fbf0cf', sun: [.70, .62], sunC: '#fffdf0', sunR: .035, cloud: .35, cloudC: '#ffffff', stars: 0, land: ['#a9b99a', '#8aa06a', '#58763f'], rough: .3, fg: 'daisies', fx: 'pollen', tint: '#fffaf0', accent: '#d9590f', ink: 'dark' },
  kelp:      { name: 'Kelp forest',      top: '#7fd0b0', mid: '#1f7c78', low: '#06303c', sun: [.55, .98], sunC: '#f4ffd8', sunR: .06, cloud: 0, cloudC: '#1f7c78', stars: 0, land: ['#0d4a50', '#083840', '#04222b'], rough: .5, water: 1, fg: 'kelp', fx: 'bubbles', tint: '#062e36', accent: '#ffd479', ink: 'light' },
};

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const FRAG = `precision highp float;
uniform vec2 R; uniform vec3 top, mid, low, sunC, cloudC, L0, L1, L2; uniform vec2 sun; uniform float sunR, cloud, stars, rough, table, haze, snow, sea, water, ecl;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 7; i++) { s += a * n(p); p = mat2(1.6,1.2,-1.2,1.6) * p + 7.3; a *= .5; } return s; }
float ridged(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 7; i++) { s += a * (1. - abs(2. * n(p) - 1.)); p = p * 2.03 + 3.1; a *= .48; } return s; }
vec3 sky(vec2 u, float asp){
  vec3 c = mix(low, mid, smoothstep(.18, .52, u.y)); c = mix(c, top, smoothstep(.42, 1.02, u.y));
  vec2 d = (u - sun) * vec2(asp, 1.); float r = length(d);
  c += sunC * .30 * exp(-r * 4.5) + sunC * .28 * exp(-r * 13.);
  if (stars > 0.) {
    vec2 g = u * vec2(asp, 1.) * 190.; float s = h(floor(g)); vec2 o = fract(g) - .5 - .3 * (vec2(h(floor(g)+3.), h(floor(g)+9.)) - .5);
    float band = exp(-pow((u.y - .30 - u.x * .62) * 4.2, 2.)); float dust = fbm(u * vec2(asp,1.) * 5.);
    c += stars * band * smoothstep(.35, .8, dust) * mix(vec3(.34,.30,.62), vec3(.75,.58,.62), dust) * .55 * smoothstep(.3, .6, u.y);
    c += stars * step(.965 - band * .05, s) * smoothstep(.22, .0, length(o)) * (.25 + .9 * pow(h(floor(g)+1.7), 6.)) * smoothstep(.28, .6, u.y);
  }
  if (ecl > .5) { float an = atan(d.y, d.x); c += sunC * (.55 + .9 * fbm(vec2(an * 3.2, r * 7.))) * exp(-max(r - sunR, 0.) * 17.); c = mix(c, vec3(.012,.004,.006), smoothstep(sunR, sunR * .97, r)); } else c = mix(c, sunC, smoothstep(sunR, sunR * .93, r));
  if (cloud > 0.) {
    vec2 q = vec2(u.x * asp * 1.5, u.y * 4.6 + 1.5); vec2 w = vec2(fbm(q), fbm(q + 5.2)); float f = fbm(q + 1.7 * w);
    float m = smoothstep(.62 - cloud * .30, .92 - cloud * .22, f) * smoothstep(.22, .42, u.y);
    float lit = smoothstep(.1, -.25, fbm(q + 1.7 * w + vec2((sun.x - u.x) * .5, (sun.y - u.y) * 1.3)) - f) ;
    vec3 cc = mix(cloudC * .78, mix(cloudC, sunC, .55), lit * exp(-r * 1.5) + .12);
    c = mix(c, cc, m * (.55 + .4 * cloud));
  }
  return c;
}
float ridge(float x, float i){
  float b = fbm(vec2(x * (1.1 + i * .5) + i * 17.3, i * 4.)) - .5, r = ridged(vec2(x * (1.0 + i * .4) + i * 9.1, i * 2.7)) - .5;
  float y = .40 - i * .085 + mix(b * .22, r * .42, rough) * (1. - i * .2);
  if (table > .5 && i < .5) { float t = smoothstep(.55,.66,x) * smoothstep(1.55,1.40,x); y = max(y - .05, t * (.52 + .008 * n(vec2(x * 40., 1.)))); }
  return y;
}
void main(){
  vec2 u = gl_FragCoord.xy / R; float asp = R.x / R.y, x = u.x * asp;
  if (water > .5) {
    vec3 c = mix(low, mid, smoothstep(.0, .62, u.y)); c = mix(c, top, smoothstep(.5, 1.12, u.y));
    float a = atan(u.x - sun.x, sun.y + .25 - u.y); float ray = fbm(vec2(a * 9., 1.3)) * fbm(vec2(a * 23., 6.)); c += vec3(.55,.8,.6) * smoothstep(.16,.5,ray) * smoothstep(.0, 1.1, u.y) * .7;
    float ca = pow(1. - abs(2. * fbm(vec2(x * 3., u.y * 14.)) - 1.), 9.); c += vec3(.7,.9,.7) * ca * smoothstep(.72, 1., u.y) * .5;
    for (int i = 0; i < 3; i++) { float f = float(i); float y = ridge(x, f) * .62; vec3 l = i == 0 ? L0 : i == 1 ? L1 : L2; c = mix(c, mix(l, c, .35 - f * .15), smoothstep(y + .004 + .02*(2.-f), y - .02, u.y)); }
    gl_FragColor = vec4(c + (h(gl_FragCoord.xy) - .5) / 90., 1.); return;
  }
  vec2 v = u; bool isSea = sea > 0. && u.y < sea;
  if (isSea) { float dep = (sea - u.y) / sea; v.y = sea + (sea - u.y) * 1.15 + (fbm(vec2(x * (6. / (dep + .12)), u.y * 190. / (dep + .3))) - .5) * .10 * (dep + .15); v.x += (fbm(vec2(x * 9., u.y * 120.)) - .5) * .03; }
  vec3 c = sky(v, asp);
  if (isSea) { c = mix(c * .82, top * .55, (sea - u.y) / sea * .75); }
  for (int i = 0; i < 3; i++) {
    float f = float(i); if (sea > 0. && i > 0) break;
    float y = ridge(x, f); if (sea > 0.) y = max(sea, .16 + y * .62 * smoothstep(.75, 1.7, x));
    vec3 l = i == 0 ? L0 : i == 1 ? L1 : L2;
    if (snow > .5) { float d = y - u.y; float gully = ridged(vec2(x * 7. + d * 2.2 + f * 4., d * 3.)); vec3 lee = mix(l, mid, .55); l = mix(l, lee, smoothstep(.40, .75, gully) * smoothstep(.0, .05, d) * (1. - f * .35)); l = mix(l, low, smoothstep(.05, .28, d) * .5); }
    else { float t = fbm(vec2(x * 7. + f * 5., u.y * 22.)); l *= .84 + .32 * t; }
    l = mix(l, low, (haze * .55 + .14) * (1. - f * .4) * smoothstep(y - .30, y, u.y) * .8 + haze * .25 * (1. - f * .45));
    float e = 1.6 / R.y; c = mix(c, l, smoothstep(y + e, y - e, u.y) * (isSea ? 0. : 1.));
    if (haze > 0.) c = mix(c, low, haze * .5 * smoothstep(.16, .0, abs(u.y - y + .10)) * fbm(vec2(x * 2. + f, u.y * 7.)));
  }
  c *= 1. - .30 * pow(length((u - .5) * vec2(1.05, .9)), 2.6);
  gl_FragColor = vec4(c + (h(gl_FragCoord.xy) - .5) / 90., 1.);
}`;

// A steady random so a scene is the same every time.
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

function paint(id, w, hgt) {
  if (LOOKS[id].wall) { const o = document.createElement('canvas'); o.width = w; o.height = hgt; LOOKS[id].wall(o.getContext('2d'), w, hgt, rng(id.length * 977 + 13)); return o; }
  const k = LOOKS[id], g = document.createElement('canvas'); g.width = w; g.height = hgt;
  const gl = g.getContext('webgl', { preserveDrawingBuffer: true, antialias: false }), out = document.createElement('canvas'); out.width = w; out.height = hgt; const c = out.getContext('2d');
  if (gl) {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
    const u = n => gl.getUniformLocation(p, n), v3 = (n, h) => gl.uniform3fv(u(n), rgb(h));
    gl.viewport(0, 0, w, hgt); gl.uniform2f(u('R'), w, hgt); gl.uniform2f(u('sun'), ...k.sun);
    v3('top', k.top); v3('mid', k.mid); v3('low', k.low); v3('sunC', k.sunC); v3('cloudC', k.cloudC); k.land.forEach((l, i) => v3('L' + i, l));
    for (const n of ['sunR', 'cloud', 'stars', 'rough', 'table', 'haze', 'snow', 'sea', 'water', 'ecl']) gl.uniform1f(u(n), k[n] || 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3); c.drawImage(g, 0, 0); gl.getExtension('WEBGL_lose_context')?.loseContext();
  } else { const s = c.createLinearGradient(0, 0, 0, hgt); s.addColorStop(0, k.top); s.addColorStop(.5, k.mid); s.addColorStop(.8, k.low); s.addColorStop(1, k.land[2]); c.fillStyle = s; c.fillRect(0, 0, w, hgt); }
  c.save(); c.scale(hgt / 1000, hgt / 1000); (FRONT[k.fg] || (() => {}))(c, w / hgt * 1000, k, rng(id.length * 977 + 13)); c.restore();
  return out;
}

// Foregrounds, drawn on a page 1000 units tall.
function branch(c, x, y, a, len, wid, r, depth, leaf) {
  const nx = x + Math.cos(a) * len, ny = y + Math.sin(a) * len;
  c.lineWidth = wid; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a + .2) * len * .5, y + Math.sin(a + .2) * len * .5, nx, ny); c.stroke();
  if (depth <= 0) return leaf(nx, ny);
  const n = r() > .6 ? 3 : 2; for (let i = 0; i < n; i++) branch(c, nx, ny, a + (i - (n - 1) / 2) * (.45 + r() * .35) + (r() - .5) * .25, len * (.70 + r() * .16), wid * .66, r, depth - 1, leaf);
  if (depth < 3) leaf(nx, ny);
}
const blades = (c, W, r, col, n, hi, base = 1000) => { c.strokeStyle = col; for (let i = 0; i < n; i++) { const x = r() * W, l = hi * (.4 + r() * .8), b = (r() - .35) * l * .5; c.lineWidth = 1 + r() * 2.2; c.beginPath(); c.moveTo(x, base); c.quadraticCurveTo(x + b * .2, base - l * .6, x + b, base - l); c.stroke(); } };
const FRONT = {
  windpump(c, W, k, r) {
    const x = W * .30, y = 900, H = 330, col = '#080b1f'; c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, 1000); c.lineTo(0, 905); c.bezierCurveTo(W * .25, 880, W * .5, 920, W, 890); c.lineTo(W, 1000); c.fill();
    c.lineWidth = 5; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 46, y); c.lineTo(x + s * 7, y - H); c.stroke(); }
    c.lineWidth = 2.4; for (let i = 0; i < 6; i++) { const f = i / 6, g = (i + 1) / 6, wa = 46 - 39 * f, wb = 46 - 39 * g; c.beginPath(); c.moveTo(x - wa, y - H * f); c.lineTo(x + wb, y - H * g); c.moveTo(x + wa, y - H * f); c.lineTo(x - wb, y - H * g); c.moveTo(x - wb, y - H * g); c.lineTo(x + wb, y - H * g); c.stroke(); }
    c.save(); c.translate(x, y - H - 12); c.rotate(.16); for (let i = 0; i < 18; i++) { c.rotate(Math.PI / 9); c.beginPath(); c.moveTo(-4, -20); c.lineTo(-10, -74); c.lineTo(9, -72); c.lineTo(3, -20); c.fill(); } c.lineWidth = 2; for (const q of [46, 66]) { c.beginPath(); c.arc(0, 0, q, 0, 7); c.stroke(); } c.beginPath(); c.arc(0, 0, 10, 0, 7); c.fill(); c.restore();
    c.lineWidth = 4; c.beginPath(); c.moveTo(x, y - H - 12); c.lineTo(x + 105, y - H - 4); c.stroke(); c.beginPath(); c.moveTo(x + 92, y - H - 34); c.lineTo(x + 158, y - H - 42); c.lineTo(x + 152, y - H + 34); c.lineTo(x + 92, y - H + 20); c.fill();
    c.beginPath(); c.ellipse(x + 190, 898, 92, 13, 0, 0, 7); c.fill(); c.fillRect(x + 98, 872, 184, 26); c.fillStyle = '#5a6bb0'; c.globalAlpha = .55; c.beginPath(); c.ellipse(x + 190, 872, 90, 8, 0, 0, 7); c.fill(); c.globalAlpha = 1;
    const hx = W * .70; c.fillStyle = col; c.fillRect(hx, 838, 130, 62); c.beginPath(); c.moveTo(hx - 34, 846); c.lineTo(hx + 14, 806); c.lineTo(hx + 124, 806); c.lineTo(hx + 160, 846); c.fill(); c.fillRect(hx + 96, 786, 14, 24); for (const p of [-28, 154]) c.fillRect(hx + p, 844, 5, 56);
    const gl = c.createRadialGradient(hx + 58, 874, 2, hx + 58, 874, 120); gl.addColorStop(0, 'rgba(255,190,100,.6)'); gl.addColorStop(1, 'rgba(255,190,100,0)'); c.fillStyle = gl; c.fillRect(hx - 80, 760, 280, 240); c.fillStyle = '#ffce86'; c.fillRect(hx + 26, 860, 20, 20); c.fillRect(hx + 74, 860, 18, 40);
    blades(c, W, r, col, 420, 34);
  },
  jacaranda(c, W, k, r) {
    const road = c.createLinearGradient(0, 800, 0, 1000); road.addColorStop(0, '#6e5794'); road.addColorStop(1, '#3a2c5c'); c.fillStyle = road; c.beginPath(); c.moveTo(0, 1000); c.lineTo(0, 850); c.bezierCurveTo(W * .3, 822, W * .7, 822, W, 850); c.lineTo(W, 1000); c.fill();
    for (let i = 0; i < 1500; i++) { const y = 836 + Math.pow(r(), .7) * 164; c.fillStyle = ['#c79be6', '#a97bd3', '#e6c2ee'][i % 3]; c.globalAlpha = .5 + r() * .4; c.beginPath(); c.ellipse(r() * W, y, 1.5 + (y - 830) / 40, 1 + (y - 830) / 90, 0, 0, 7); c.fill(); } c.globalAlpha = 1;
    const tree = (x, s, a) => { c.strokeStyle = '#2b2046'; c.lineCap = 'round'; const pts = []; branch(c, x, 900 + s * 40, a, 150 * s, 30 * s, r, 5, (px, py) => pts.push([px, py])); for (const pass of [0, 1, 2]) for (const [px, py] of pts) for (let j = 0; j < 9; j++) { c.fillStyle = [['#5d4494', '#6b50a4'], ['#8a68c4', '#9a78d0'], ['#bd98e4', '#d9b9f0']][pass][j & 1]; c.globalAlpha = .75; const q = 40 * s * (1 - pass * .16); c.beginPath(); c.ellipse(px + (r() - .5) * q * 2.4, py + (r() - .5) * q * 1.5 - pass * 9 * s, (4 + r() * 9) * s, (3 + r() * 6) * s, r() * 3, 0, 7); c.fill(); } c.globalAlpha = 1; };
    tree(W * .76, .62, -1.62); tree(W * .60, .42, -1.5); tree(W * .06, 1.25, -1.25); tree(W * .985, 1.2, -1.95);
  },
  grass(c, W, k, r) { blades(c, W, r, '#8a7142', 1500, 90); blades(c, W, r, '#4d4027', 1600, 74); blades(c, W, r, '#17140e', 1500, 52); c.strokeStyle = '#17140e'; c.lineWidth = 5; for (let i = 0; i < 9; i++) { const x = W * (i / 8) + 20; c.beginPath(); c.moveTo(x, 1000); c.lineTo(x + 3, 890); c.stroke(); } c.lineWidth = 1.4; for (const y of [902, 926, 950]) { c.beginPath(); for (let i = 0; i <= 8; i++) { const x = W * (i / 8) + 22; i ? c.quadraticCurveTo(x - W / 16, y + 7, x, y) : c.moveTo(x, y); } c.stroke(); } },
  pines(c, W, k, r) {
    const hill = c.createLinearGradient(0, 850, 0, 1000); hill.addColorStop(0, '#f3f8fd'); hill.addColorStop(1, '#b9cfe8'); c.fillStyle = hill; c.beginPath(); c.moveTo(0, 1000); c.lineTo(0, 868); c.bezierCurveTo(W * .28, 905, W * .55, 960, W, 862); c.lineTo(W, 1000); c.fill();
    const tree = (x, y, s, a) => { c.globalAlpha = a; c.fillStyle = '#2b3d5a'; c.fillRect(x - 4 * s, y - 20 * s, 8 * s, 24 * s); for (let i = 0; i < 8; i++) { const w = (88 - i * 10.4) * s, yy = y - (14 + i * 27) * s; c.fillStyle = i & 1 ? '#27405f' : '#2f4b6d'; c.beginPath(); c.moveTo(x, yy - 46 * s); c.lineTo(x + w * .58, yy); c.quadraticCurveTo(x, yy + 9 * s, x - w * .58, yy); c.fill(); c.fillStyle = '#eef5fc'; c.beginPath(); c.moveTo(x, yy - 46 * s); c.lineTo(x + w * .5, yy - 4 * s); c.quadraticCurveTo(x + w * .22, yy - 15 * s, x + w * .05, yy - 9 * s); c.quadraticCurveTo(x - w * .2, yy - 17 * s, x - w * .46, yy - 6 * s); c.fill(); } c.globalAlpha = 1; };
    for (let i = 0; i < 26; i++) { const f = r(), x = f * W; if (f > .36 && f < .62) continue; tree(x, 880 + Math.abs(f - .5) * -30 + 30 * r(), .28 + r() * .22, .75); } for (const [f, s] of [[.05, 1.25], [.145, .85], [.21, .62], [.80, .66], [.875, 1], [.965, 1.4]]) tree(W * f, 945 + s * 14, s, 1);
  },
  reeds(c, W, k, r) { blades(c, W * .34, r, '#1a343a', 240, 190); c.save(); c.translate(W * .8, 0); blades(c, W * .2, r, '#1a343a', 150, 150); c.restore(); blades(c, W, r, '#1a343a', 700, 44); },
  acacia(c, W, k, r) {
    c.fillStyle = '#170910'; c.beginPath(); c.moveTo(0, 1000); c.lineTo(0, 900); c.bezierCurveTo(W * .3, 880, W * .6, 915, W, 886); c.lineTo(W, 1000); c.fill(); blades(c, W, r, '#170910', 900, 46, 925);
    const tree = (x, y, s) => { c.strokeStyle = c.fillStyle = '#12060c'; c.lineCap = 'round'; const tips = []; for (const a of [-1.95, -1.55, -1.15]) { c.lineWidth = 15 * s; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (a + 1.55) * 40 * s, y - 100 * s, x + Math.cos(a) * 220 * s, y - 200 * s); c.stroke(); for (let j = 0; j < 4; j++) { const tx = x + Math.cos(a) * 220 * s + (r() - .5) * 230 * s; c.lineWidth = 4 * s; c.beginPath(); c.moveTo(x + Math.cos(a) * 170 * s, y - 165 * s); c.lineTo(tx, y - 248 * s); c.stroke(); tips.push(tx); } }
      for (let i = 0; i < 900; i++) { const t = (r() + r() - 1), px = x + t * 270 * s, py = y - (262 + (1 - t * t) * 44 * r()) * s; c.globalAlpha = .9; c.beginPath(); c.ellipse(px, py, (5 + r() * 13) * s, (2.5 + r() * 5) * s, 0, 0, 7); c.fill(); } c.globalAlpha = 1; };
    tree(W * .24, 915, 1.25); tree(W * .86, 905, .55); tree(W * .77, 905, .36);
  },
  promenade(c, W, k, r) {
    c.fillStyle = '#171230'; c.beginPath(); c.moveTo(0, 1000); c.lineTo(0, 912); c.lineTo(W, 930); c.lineTo(W, 1000); c.fill(); c.strokeStyle = '#171230'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 860); c.lineTo(W, 886); c.moveTo(0, 886); c.lineTo(W, 908); c.stroke(); for (let x = 20; x < W; x += 74) { c.beginPath(); c.moveTo(x, 860); c.lineTo(x, 930); c.stroke(); }
    for (const [f, s] of [[.13, 1], [.90, .72]]) { const x = W * f, y = 925; c.lineWidth = 7 * s; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 330 * s); c.stroke(); const g = c.createRadialGradient(x, y - 345 * s, 2, x, y - 345 * s, 150 * s); g.addColorStop(0, 'rgba(255,214,150,.75)'); g.addColorStop(.25, 'rgba(255,190,130,.25)'); g.addColorStop(1, 'rgba(255,190,130,0)'); c.fillStyle = g; c.fillRect(x - 160, y - 520 * s, 320, 340 * s); c.fillStyle = '#ffe9bd'; c.beginPath(); c.arc(x, y - 345 * s, 15 * s, 0, 7); c.fill(); }
  },
  city(c, W, k, r) {
    const rows = [['#241a45', .55, 210, 90], ['#17112f', .8, 170, 130], ['#0a0718', 1, 110, 160]];
    rows.forEach(([col, a, hi, step], q) => { let x = -20; while (x < W) { const w = 38 + r() * step * .7, h = hi * (.45 + r() * 1.2) * (1 - Math.abs(x / W - .55) * .5) + 60, y = 1000 - h; c.fillStyle = col; c.fillRect(x, y, w, h); if (r() > .7) c.fillRect(x + w * .45, y - 28, 3, 28); for (let yy = y + 12; yy < 990; yy += 13) for (let xx = x + 7; xx < x + w - 8; xx += 11) if (r() > .66 + q * .05) { c.fillStyle = ['#ffcf87', '#ffe3b5', '#8fe6ea', '#ff9fc6'][Math.floor(r() * r() * 4)]; c.globalAlpha = a * (.35 + r() * .5); c.fillRect(xx, yy, 5, 6); c.globalAlpha = 1; } x += w + r() * 12; }
      if (q === 0) { const tx = W * .63; c.fillStyle = '#2a1f50'; c.beginPath(); c.moveTo(tx - 9, 1000); c.lineTo(tx - 6, 560); c.lineTo(tx + 6, 560); c.lineTo(tx + 9, 1000); c.fill(); c.fillRect(tx - 24, 610, 48, 34); c.fillRect(tx - 17, 648, 34, 12); c.fillRect(tx - 1.5, 500, 3, 64); c.fillStyle = '#ff6f91'; c.fillRect(tx - 24, 624, 48, 5); c.beginPath(); c.arc(tx, 500, 4, 0, 7); c.fill(); } });
  },
  daisies(c, W, k, r) {
    blades(c, W, r, '#5f7d42', 1400, 80);
    const list = []; for (let i = 0; i < 950; i++) { const d = Math.pow(r(), .75); list.push([r() * W, 770 + d * 235, 3 + d * d * 25, r()]); } list.sort((a, b) => a[1] - b[1]);
    for (const [x, y, s, v] of list) { if (s > 9) { c.strokeStyle = '#4e6d35'; c.lineWidth = s * .13; c.beginPath(); c.moveTo(x, y); c.lineTo(x + s * .2, y + s * 2.6); c.stroke(); } const petal = v < .62 ? ['#f58220', '#ffa73d'] : v < .85 ? ['#ffd54a', '#ffe68a'] : ['#ffffff', '#f3ecff']; for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283; c.fillStyle = petal[i & 1]; c.beginPath(); c.ellipse(x + Math.cos(a) * s * .62, y + Math.sin(a) * s * .38, s * .42, s * .16, Math.atan2(Math.sin(a) * .6, Math.cos(a)), 0, 7); c.fill(); } c.fillStyle = v < .85 ? '#5c2f12' : '#f2b21d'; c.beginPath(); c.ellipse(x, y, s * .27, s * .17, 0, 0, 7); c.fill(); }
  },
  kelp(c, W, k, r) {
    for (const [n, col, a, s] of [[15, '#2f8f78', .35, .6], [11, '#1c6a58', .7, .85], [8, '#0a3b38', 1, 1.25]]) for (let i = 0; i < n; i++) { const x = (i + r() * .9) / n * W; if (s > 1 && x > W * .3 && x < W * .7) continue; c.globalAlpha = a; c.strokeStyle = c.fillStyle = col; c.lineWidth = 6 * s; const ph = r() * 6, H = 700 + r() * 420, f = t => x + Math.sin(t * 5 + ph) * 30 * s + t * 24; c.beginPath(); for (let t = 0; t <= 1; t += .02) c.lineTo(f(t), 1010 - t * H); c.stroke();
      for (let t = .05; t < 1; t += .045) { const px = f(t), py = 1010 - t * H, d = (Math.round(t / .045) & 1) ? 1 : -1, l = (60 + r() * 50) * s; c.beginPath(); c.moveTo(px, py); c.bezierCurveTo(px + d * l * .3, py - 22 * s, px + d * l * .8, py - 6 * s, px + d * l, py + 26 * s); c.bezierCurveTo(px + d * l * .6, py + 20 * s, px + d * l * .3, py + 12 * s, px, py); c.fill(); c.beginPath(); c.ellipse(px + d * 8 * s, py - 2, 7 * s, 5 * s, 0, 0, 7); c.fill(); } } c.globalAlpha = 1;
  },
};

// What drifts through the air. Capped at 25 frames a second, and stopped whenever nobody can see it.
class Weather {
  constructor(cv) { this.c = cv; this.x = cv.getContext('2d'); this.on = false; this.p = []; }
  set(kind, bw = innerWidth, bh = innerHeight, count) { this.kind = kind; const w = this.w = bw, h = this.h = bh, k = this.k = bw > 1700 ? .6 : 1; this.c.width = Math.round(bw * k); this.c.height = Math.round(bh * k); const n = count ? (kind ? count : 0) : { crows: 9, rain: 170, snow: 150, petals: 46, embers: 50, feathers: 34, bubbles: 40, pollen: 46, stars: 26, fog: 7 }[kind] || (ADD.effect[kind] || {}).wide || 0; this.p = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, z: .3 + Math.random() * .7, a: Math.random() * 6.28 })); if (!n) { this.x.clearRect(0, 0, w, h); } this.flash = 0; }
  play(on) { if (on === this.on) return; this.on = on; if (on) { this.last = 0; this.next(); } }
  next() { clearTimeout(this.timer); this.timer = setTimeout(() => requestAnimationFrame(t => this.loop(t)), 38); }
  loop(t) { if (!this.on) return; this.next(); const d = Math.min(.06, (t - this.last) / 1000); this.last = t; if (this.p.length) this.draw(d, t / 1000); }
  draw(d, t) {
    const { x: c, p, kind } = this, W = this.w, H = this.h; c.setTransform(this.k, 0, 0, this.k, 0, 0); c.clearRect(0, 0, W, H); const small = W < 500, own = ADD.effect[kind];
    for (const q of p) {
      if (own) own.draw(c, q, d, t, W, H);
      if (kind === 'rain') { q.y += 1100 * q.z * d; q.x -= 130 * q.z * d; c.strokeStyle = `rgba(210,225,240,${.10 + q.z * .16})`; c.lineWidth = q.z * 1.3; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x + 3 * q.z, q.y - 26 * q.z); c.stroke(); }
      else if (kind === 'snow') { q.y += 46 * q.z * d; q.x += Math.sin(t * .7 + q.a) * 16 * d; c.fillStyle = `rgba(255,255,255,${q.z * .8})`; c.beginPath(); c.arc(q.x, q.y, 1 + q.z * 2.4, 0, 7); c.fill(); }
      else if (kind === 'petals') { q.y += 44 * q.z * d; q.x += (18 + Math.sin(t + q.a) * 34) * d; c.save(); c.translate(q.x, q.y); c.rotate(t * .8 + q.a); c.fillStyle = `rgba(214,176,240,${.4 + q.z * .5})`; c.beginPath(); c.ellipse(0, 0, 7 * q.z, 4 * q.z * Math.abs(Math.cos(t * 1.1 + q.a)) + 1, 0, 0, 7); c.fill(); c.restore(); }
      else if (kind === 'embers') { q.y -= 38 * q.z * d; q.x += Math.sin(t + q.a) * 20 * d; c.fillStyle = `rgba(255,${150 + 70 * q.z | 0},80,${(.5 + .5 * Math.sin(t * 2.4 + q.a)) * .8})`; c.beginPath(); c.arc(q.x, q.y, 1 + q.z * 1.5, 0, 7); c.fill(); }
      else if (kind === 'feathers') {
        if (q.z > .62) { q.y += 40 * q.z * d; q.x += Math.sin(t * .9 + q.a) * 46 * d; c.save(); c.translate(q.x, q.y); c.rotate(q.a + Math.sin(t * .9 + q.a) * .8); c.scale(q.z, q.z); c.fillStyle = 'rgba(8,4,6,.72)'; c.beginPath(); c.moveTo(0, -20); c.bezierCurveTo(9, -10, 7, 10, 1, 22); c.lineTo(-1, 22); c.bezierCurveTo(-7, 12, -7, -8, 0, -20); c.fill(); c.strokeStyle = 'rgba(255,255,255,.13)'; c.lineWidth = .8; c.beginPath(); c.moveTo(0, -18); c.lineTo(0, 27); c.stroke(); c.restore(); }
        else { q.y += 24 * q.z * d; q.x += (10 + Math.sin(t + q.a) * 14) * d; c.fillStyle = `rgba(235,225,222,${.22 + q.z * .5})`; c.beginPath(); c.arc(q.x, q.y, .8 + q.z * 2, 0, 7); c.fill(); }
      }
      else if (kind === 'crows') {
        const z = (small ? .20 : .34) + q.z * (small ? .36 : .5); q.x += (46 + 60 * q.z) * d; q.y += (Math.sin(t * .8 + q.a) * 12 - 7) * d; const flap = Math.sin(t * (6 - q.z * 2) + q.a * 3);
        c.save(); c.translate(q.x, q.y); c.rotate(-.16 + Math.sin(t * .8 + q.a) * .08); c.scale(z, z); c.fillStyle = 'rgba(7,3,4,.92)'; c.fill(Weather.body); c.save(); c.scale(1, .32 + .68 * (.5 + .5 * flap)); c.fill(Weather.wing); c.restore(); c.save(); c.scale(1, -(.18 + .42 * (.5 - .5 * flap))); c.fill(Weather.wing); c.restore(); c.restore();
        if (q.x > W + 60) { q.x = -60 - Math.random() * 120; q.y = H * (.1 + Math.random() * .85); } continue;
      }
      else if (kind === 'bubbles') { q.y -= 52 * q.z * d; q.x += Math.sin(t * 1.4 + q.a) * 14 * d; c.strokeStyle = `rgba(230,255,240,${.2 + q.z * .35})`; c.lineWidth = 1; c.beginPath(); c.arc(q.x, q.y, 2 + q.z * 6, 0, 7); c.stroke(); }
      else if (kind === 'pollen') { q.y += Math.sin(t * .5 + q.a) * 10 * d; q.x += 14 * q.z * d; c.fillStyle = `rgba(255,244,190,${.45 + .4 * Math.sin(t + q.a)})`; c.beginPath(); c.arc(q.x, q.y, 1.5 + q.z * 2, 0, 7); c.fill(); }
      else if (kind === 'stars') { const v = Math.max(0, Math.sin(t * .9 * q.z + q.a)); c.fillStyle = `rgba(255,250,235,${v * .9})`; c.beginPath(); c.arc(q.x, q.y * .5, .8 + q.z, 0, 7); c.fill(); }
      else if (kind === 'fog') { q.x += 13 * q.z * d; const r = 330 * q.z + 170, y = H * (.52 + .4 * ((q.a / 6.28) - .3)); if (q.x > W + r) q.x = -r; const g = c.createRadialGradient(q.x, y, 0, q.x, y, r); g.addColorStop(0, 'rgba(236,238,228,.20)'); g.addColorStop(1, 'rgba(236,238,228,0)'); c.fillStyle = g; c.fillRect(q.x - r, y - r, r * 2, r * 2); continue; }
      if (q.y > H + 30) { q.y = -20; q.x = Math.random() * (W + 160); } if (q.y < -30) { q.y = H + 20; q.x = Math.random() * W; } if (q.x > W + 170) q.x = -10; if (q.x < -30) q.x = W + 20;
    }
  }
}
Weather.body = new Path2D('M-46 -3L-74 -11L-70 2L-76 10L-44 7C-14 15 20 11 36 4L56 3L39 -5C26 -13 -14 -12 -46 -3Z'); Weather.wing = new Path2D('M20 2C24 -46 6 -79 -10 -103L-15 -86L-28 -98L-31 -75L-46 -85L-45 -61L-59 -64L-52 -42L-62 -40C-50 -20 -40 -10 -28 -2Z');
