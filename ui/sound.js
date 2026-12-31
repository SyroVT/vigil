// Draws what the speakers are playing. Each style is one shape along an edge of length L, rising up to H away from it.
const SOUND = { wave: 'Wave', line: 'Line', bars: 'Bars', ink: 'Torn ink', ribbon: 'Ribbons', dots: 'Dots', twin: 'Twin bars' };
const HUM = Array.from({ length: 48 }, (_, i) => Math.max(4, 66 * Math.exp(-i / 21) * (.55 + .45 * Math.sin(i * 1.9) * Math.cos(i * .7 + 1)) + 16 * Math.abs(Math.sin(i * .8))));
class Sound {
  // o: at (which edge it grows from), fps, and get() for the style and colour of the moment.
  constructor(canvas, o) { this.c = canvas; this.x = canvas.getContext('2d'); this.o = { at: 'bottom', fps: 40, ...o }; this.v = new Float32Array(48); this.to = new Float32Array(48); this.raf = 0; this.heard = 0; this.live = false; }
  size(w, h) { if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; } this.draw(); }
  hear(a) { if (!this.live) return; for (let i = 0; i < 48; i++) this.to[i] = a[i] / 99; this.heard = performance.now(); this.wake(); }
  still(a) { for (let i = 0; i < 48; i++) this.v[i] = a[i] / 99; this.draw(); }
  play(on) { this.live = on; if (!on) { clearTimeout(this.raf); this.raf = 0; } else this.draw(); }
  next() { this.raf = setTimeout(() => requestAnimationFrame(t => this.tick(t)), 1000 / this.o.fps - 5); }
  wake() { if (!this.raf && this.live) this.next(); }
  // Fast up, slow down. When the sound stops the picture settles, then nothing runs until there is something to hear.
  tick(t) {
    if (!this.live) return; this.next(); const d = Math.min(4, (t - (this.was || t - 16)) / 16.7); this.was = t;
    if (performance.now() - this.heard > 350) this.to.fill(0); let sum = 0;
    for (let i = 0; i < 48; i++) { this.v[i] += (this.to[i] - this.v[i]) * (1 - Math.pow(this.to[i] > this.v[i] ? .52 : .87, d)); sum += this.v[i]; }
    this.draw(); if (sum < .05) { this.v.fill(0); this.draw(); clearTimeout(this.raf); this.raf = 0; }
  }
  draw() {
    const { x: g, c } = this, W = c.width, T = c.height, { style, color } = this.o.get(), at = this.o.at, tall = at === 'left' || at === 'right', L = tall ? T : W, H = tall ? W : T; if (!W || !T) return;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, T);
    g.setTransform(...({ bottom: [1, 0, 0, -1, 0, T], top: [1, 0, 0, 1, 0, 0], left: [0, 1, 1, 0, 0, 0], right: [0, 1, -1, 0, W, 0] })[at]);
    // Bass in the middle, treble at both ends, so it stays balanced around the centre of the screen.
    const p = []; for (let i = 47; i >= 0; i--) p.push(this.v[i]); for (let i = 0; i < 48; i++) p.push(this.v[i]);
    g.fillStyle = g.strokeStyle = color; g.lineJoin = g.lineCap = 'round'; (SHAPE[style] || SHAPE.wave)(g, p, L, H, color);
  }
}
const curve = (g, p, L, f) => { const n = p.length, s = L / (n - 1); g.moveTo(0, f(p[0], 0)); for (let i = 1; i < n; i++) { const a = (i - 1) * s, b = i * s, m = (a + b) / 2; g.bezierCurveTo(m, f(p[i - 1], i - 1), m, f(p[i], i), b, f(p[i], i)); } };
const under = (g, p, L, f) => { g.beginPath(); curve(g, p, L, f); g.lineTo(L, 0); g.lineTo(0, 0); g.closePath(); g.fill(); };
const SHAPE = {
  wave(g, p, L, H) { const b = Math.max(1.5, H * .035); g.globalAlpha = .86; under(g, p, L, v => b + v * (H - b)); g.globalAlpha = 1; },
  line(g, p, L, H) { const w = Math.max(1.5, Math.min(3, H / 40)); g.lineWidth = w; g.beginPath(); curve(g, p, L, v => w + v * (H - w * 2)); g.stroke(); },
  bars(g, p, L, H) { const n = p.length, s = L / n, b = Math.max(1.5, H * .025); g.beginPath(); for (let i = 0; i < n; i++) g.rect(i * s + s * .2, 0, s * .6, b + p[i] * (H - b)); g.fill(); },
  // Black torn paper with the colour showing through behind it, like the edges of the cards.
  ink(g, p, L, H, color) { const n = p.length, s = L / n, path = (k, b) => { g.beginPath(); g.moveTo(0, 0); for (let i = 0; i < n; i++) { const j = Math.sin(i * 12.9) * .5, v = b + p[i] * (H - b) * k; g.lineTo((i + .12) * s, b * .7 + v * .3); g.lineTo((i + .5 + j * .5) * s, v); g.lineTo((i + .84) * s, b * .55 + v * .42); } g.lineTo(L, 0); g.closePath(); g.fill(); }; const b = Math.max(2, H * .09); g.fillStyle = color; path(1, b * 1.35); g.fillStyle = '#070304'; path(.84, b); },
  ribbon(g, p, L, H) { const n = p.length, soft = p.map((_, i) => { let a = 0, k = 0; for (let j = -3; j <= 3; j++) if (p[i + j] !== undefined) { a += p[i + j]; k++; } return a / k; }), b = Math.max(1.5, H * .03); g.globalAlpha = .26; under(g, soft, L, (v, i) => b + Math.min(1, v * 1.35) * (H - b)); g.globalAlpha = .42; under(g, soft, L, (v, i) => b + (.6 * v + .4 * (soft[(i + 5) % n])) * (H - b)); g.globalAlpha = .9; under(g, p, L, v => b + v * .62 * (H - b)); g.globalAlpha = 1; },
  dots(g, p, L, H) { const n = p.length, s = L / n, d = Math.min(s * .56, 9), y = d * 1.7, rows = Math.max(2, Math.floor(H / y)); for (let i = 0; i < n; i++) { const k = 1 + Math.round(p[i] * (rows - 1)); for (let r = 0; r < k; r++) { g.globalAlpha = .4 + .6 * r / rows; g.fillRect(i * s + (s - d) / 2, r * y + 1, d, d); } } g.globalAlpha = 1; },
  twin(g, p, L, H) { const n = p.length, s = L / n, b = Math.max(1, H * .02); g.beginPath(); for (let i = 0; i < n; i++) { const h2 = b + p[i] * (H / 2 - b); g.rect(i * s + s * .24, H / 2 - h2, s * .52, h2 * 2); } g.fill(); },
};
const soundLook = () => ({ style: st.cfg.sound.style, color: st.cfg.sound.color || LOOKS[st.cfg.look].hum || LOOKS[st.cfg.look].accent });
