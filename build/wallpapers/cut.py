"""Cuts the pose sheets of the cats and dogs into the pieces the dock and the card use.

  python3 build/wallpapers/cut.py <folder with black-s-4.png, white-s-4.png, puppy-s-4.png> [name...]     needs numpy, opencv-python-headless and pillow

A sheet is four poses on flat green, two by two: peeking over a ledge, the same with happy eyes, curled up asleep, sitting.
The sheets and the closed-eye paintings (build/wallpapers/src) are too big for the repo and are kept apart.
Numbers below are pixels of a 1272 wide picture of one pose. Pieces for the dock share one frame, 150 wide with the ledge at y 100."""
import sys, cv2, numpy as np
from pathlib import Path
from PIL import Image

src, out = Path(sys.argv[1]), Path(__file__).resolve().parents[2] / 'assets/art/pets'; out.mkdir(parents=True, exist_ok=True)
W, TOP, D = 150, 100, 2.5                       # the shared frame, and pixels kept per unit
WHO = {
    'black': dict(size=.158, mid=713, gmid=560, ledge=634, paw=[[515, 640], [530, 585], [590, 562], [640, 580], [665, 640], [665, 712], [515, 712]],
                  ear=[[440, 60], [630, 150], [610, 262], [505, 305], [440, 300]], root=[560, 255], turn=12, eyes=[(610, 362, 460, 357), (815, 362, 668, 367)], eye=(64, 58), tail=[[816, 336], [740, 356], [740, 436], [760, 500], [736, 564], [716, 618], [776, 620], [832, 524], [840, 356]], charm=[(714, 626, 32), [[708, 551], [718, 551], [719, 582], [725, 591], [723, 600], [702, 600], [704, 590], [707, 582]]]),
    'white': dict(size=.158, mid=703, gmid=563, ledge=612, paw=[[478, 640], [492, 570], [545, 540], [600, 560], [630, 620], [630, 700], [478, 700]],
                  ear=[[440, 50], [620, 135], [600, 250], [505, 295], [440, 280]], root=[555, 245], turn=12, eyes=[(610, 350, 482, 340), (793, 350, 668, 356)], eye=(62, 56), tail=[[844, 352], [758, 440], [766, 516], [740, 548], [716, 620], [808, 628], [888, 508], [874, 404]], charm=[[[623, 532], [689, 548], [702, 542], [717, 548], [785, 536], [785, 581], [717, 568], [702, 574], [689, 567], [623, 581]], [[670, 573], [689, 567], [679, 596], [647, 654], [644, 629], [625, 629], [647, 587]], [[715, 567], [740, 575], [754, 596], [780, 629], [763, 631], [759, 652], [728, 599]], [[696, 571], [710, 571], [710, 588], [696, 588]], (705, 608, 23)]),
    'puppy': dict(size=.158, mid=707, gmid=557, ledge=622, paw=[[492, 640], [505, 575], [555, 545], [610, 570], [642, 630], [642, 708], [492, 708]],
                  ear=[[350, 215], [470, 130], [545, 150], [531, 300], [520, 420], [440, 480], [350, 340]], root=[535, 185], turn=-9, eyes=[(610, 310, 478, 278), (800, 308, 672, 304)], eye=(56, 54), tail=[[852, 400], [822, 476], [810, 516], [786, 528], [784, 588], [848, 596], [904, 516], [890, 444]], charm=[(707, 614, 30), [[697, 541], [708, 541], [710, 578], [715, 586], [706, 598], [700, 593], [697, 575]]]),
}
def poly(shape, pts, k, soft):
    m = np.zeros(shape, np.float32); cv2.fillPoly(m, [np.round(np.array(pts, np.float32) * k).astype(np.int32)], 1); return cv2.GaussianBlur(m, (0, 0), soft * k) if soft else m
def keyed(rgb):
    a = rgb.astype(np.float32); d = (a[..., 1] - np.maximum(a[..., 0], a[..., 2])) / 255; al = np.clip((1 - np.clip(d / .8, 0, 1) - .14) / .8, 0, 1)[..., None]
    f = np.clip((a - (1 - al) * np.array([0, 255, 0], np.float32)) / np.maximum(al, .08), 0, 255); f[..., 1] = np.minimum(f[..., 1], np.maximum(f[..., 0], f[..., 2]))
    # near the outline nothing is greener than warm fur
    rim = 1 - cv2.GaussianBlur(cv2.erode((al[..., 0] > .97).astype(np.float32), np.ones((41, 41))), (0, 0), 6); lo, hi = np.minimum(f[..., 0], f[..., 2]), np.maximum(f[..., 0], f[..., 2]); f[..., 1] = f[..., 1] * (1 - rim) + np.minimum(f[..., 1], lo + (hi - lo) * .66) * rim
    # the last few pixels take their colour from the fur just inside, so no green or yellow is left round it
    solid = cv2.erode((al[..., 0] > .97).astype(np.float32), np.ones((7, 7))); near = cv2.GaussianBlur(solid, (0, 0), 4)[..., None]; inside = cv2.GaussianBlur(f * solid[..., None], (0, 0), 4) / np.maximum(near, 1e-4); t = (1 - cv2.GaussianBlur(solid, (0, 0), 1))[..., None] * np.clip(near / .06, 0, 1) * .85; f = f * (1 - t) + inside * t
    return np.concatenate([f * al, al * 255], -1)   # premultiplied
def save(a, name, q=88):
    al = np.clip(a[..., 3:], 1e-3, 255); i = Image.fromarray(np.concatenate([np.clip(a[..., :3] * 255 / al, 0, 255), np.clip(a[..., 3:], 0, 255)], -1).round().astype(np.uint8)); i.save(out / f'{name}.webp', quality=q, alpha_quality=95, method=6); print(name, i.size, (out / f'{name}.webp').stat().st_size // 1024, 'KB')
def put(a, k, scale, x, y, w, h, ax, ay, dens=D):
    """Draws picture a so that its point x, y lands on ax, ay in a w by h frame."""
    s = scale * dens / k; M = np.array([[s, 0, ax * dens - x * k * s], [0, s, ay * dens - y * k * s]], np.float32); b = cv2.GaussianBlur(a, (0, 0), max(.01, .42 / s)) if s < 1 else a; return np.clip(cv2.warpAffine(b, M, (round(w * dens), round(h * dens)), flags=cv2.INTER_CUBIC), 0, 255)
def bend(a, m, root, deg, k):
    H, WW = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:WW].astype(np.float32); px, py = root[0] * k, root[1] * k; dx, dy = xx - px, yy - py; far = np.hypot(dx, dy); lean = m * np.clip(far / (far[m > .5].max() * .5), 0, 1) ** 1.2; t = np.radians(-deg) * lean; c, s = np.cos(t), np.sin(t)
    return cv2.remap(a, (px + dx * c - dy * s).astype(np.float32), (py + dx * s + dy * c).astype(np.float32), cv2.INTER_LINEAR)
def coat(a, kind):
    """Another colour of fur. Eyes, nose, ribbon and the inside of the ears keep theirs."""
    al = np.maximum(a[..., 3:], 1e-3) / 255; hsv = cv2.cvtColor((a[..., :3] / al / 255).clip(0, 1).astype(np.float32), cv2.COLOR_RGB2HSV); hue, sat, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    if kind == 'ginger':
        pink = np.clip((25 - np.abs((hue + 180) % 360 - 180)) / 10, 0, 1) * np.clip((sat - .09) / .06, 0, 1); fur = np.clip((.30 - sat) / .14, 0, 1) * np.clip((v - .30) / .2, 0, 1) * (1 - pink); t = np.clip(v, 0, 1); ramp = np.stack([np.interp(t, [0, .45, .7, .84, .93, .99], c) for c in ([60, 138, 196, 226, 243, 255], [28, 70, 112, 152, 190, 232], [14, 34, 62, 94, 134, 200])], -1)
    else:
        fur = np.clip((hue - 10) / 7, 0, 1) * np.clip((60 - hue) / 10, 0, 1) * np.clip((sat - .05) / .08, 0, 1) * np.clip((v - .12) / .1, 0, 1) * (1 - np.clip((sat - .80) / .1, 0, 1)); t = np.clip(v * (1 - .45 * sat), 0, 1); ramp = np.stack([np.interp(t, [0, .35, .5, .68, .80, .90], c) for c in ([24, 62, 92, 134, 200, 252], [14, 38, 58, 90, 156, 236], [10, 26, 40, 62, 116, 214])], -1)
    fur = cv2.GaussianBlur(fur.astype(np.float32), (0, 0), 1.2)[..., None]; r = a.copy(); r[..., :3] = a[..., :3] * (1 - fur) + ramp * al * fur; return r
for name, base, tint in [('black', 'black', None), ('white', 'white', None), ('puppy', 'puppy', None), ('ginger', 'white', 'ginger'), ('cocoa', 'puppy', 'cocoa')]:
    if sys.argv[2:] and name not in sys.argv[2:]: continue
    o = WHO[base]; sheet = np.asarray(Image.open(src / f'{base}-s-4.png').convert('RGB')); H, WW = sheet.shape[0] // 2, sheet.shape[1] // 2; k = WW / 1272 * .5; S = o['size'] / 1
    def dye(q, i):
        if not tint: return q
        c = coat(q, tint)
        if i > 1: return c
        m = charm(q.shape[:2], (0, o['gmid'] - o['mid'])[i])[..., None]; return c * (1 - m) + q * m             # the bell, bow or tag stays as it was
    def charm(sh, dx=0):
        m = np.zeros(sh, np.float32)                # from circles (x, y, radius) and outlines
        for c in o['charm']: m = np.maximum(m, poly(sh, [[dx + c[0] + c[2] * np.cos(t), c[1] + c[2] * np.sin(t)] for t in np.linspace(0, 6.28, 40)] if isinstance(c, tuple) else [[dx + x, y] for x, y in c], k, .8))
        return m
    quad = lambda i: (lambda q: dye(q, i))(keyed(cv2.resize(sheet[(i >> 1) * H:(i >> 1) * H + H, (i % 2) * WW:(i % 2) * WW + WW], None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)))
    peek, glad, nap, sat = [quad(i) for i in range(4)]; sh = peek.shape[:2]; mir = lambda pts: [[2 * o['mid'] - x, y] for x, y in pts]
    L, R = poly(sh, o['ear'], k, 9), poly(sh, mir(o['ear']), k, 9); rr = [2 * o['mid'] - o['root'][0], o['root'][1]]; T = o['turn']
    shut, half = peek.copy(), peek.copy(); down = np.mgrid[0:sh[0], 0:sh[1]][0].astype(np.float32)
    for x, y, gx, gy in o['eyes']:
        M = np.array([[1, 0, (x - gx) * k], [0, 1, (y - gy) * k]], np.float32); g = cv2.warpAffine(glad, M, (sh[1], sh[0])); e = np.zeros(sh, np.float32); cv2.ellipse(e, (round(x * k), round(y * k)), (round(o['eye'][0] * k), round(o['eye'][1] * k)), 0, 0, 360, 1, -1); e = cv2.GaussianBlur(e, (0, 0), 5 * k)[..., None]; shut = shut * (1 - e) + g * e; e = e * np.clip((y * k + 4 * k - down) / (5 * k) + .5, 0, 1)[..., None]; half = half * (1 - e) + g * e          # halfway, the lid has come down over the top of the eye
    seq = [peek] + [bend(peek, L, o['root'], T * f, k) for f in (.45, 1, .6, .95, .4)] + [bend(peek, R, rr, -T * f, k) for f in (.45, 1, .6, .95, .4)] + [half, shut, shut, half]
    save(np.concatenate([put(f, k, S, o['mid'], o['ledge'], W, 104, W / 2, TOP) for f in seq], 1), f'{name}-peek')
    save(put(glad, k, S, o['gmid'], o['ledge'], W, 104, W / 2, TOP), f'{name}-glad')
    paws = peek * np.maximum(poly(sh, o['paw'], k, 3), poly(sh, mir(o['paw']), k, 3))[..., None]; save(put(paws, k, S, o['mid'], o['ledge'], W, 40, W / 2, 20), f'{name}-paws')
    ys, xs = np.where(nap[..., 3] > 128); save(put(nap, k, S * .98, (xs.min() + xs.max()) / 2 / k, ys.max() / k, W, 104, W / 2, 101), f'{name}-nap')
    tail = sat * poly(sh, o['tail'], k, 4)[..., None]; ys, xs = np.where(tail[..., 3] > 128); save(put(tail, k, S * 1.15, (xs.min()) / k, ys.max() / k, 60, 60, 12, 56), f'{name}-tail')
    if tint: continue
    # ears on their own, for the card. The root fades into whatever they grow from.
    e = poly(sh, o['ear'], k, 7 if T > 0 else 3)
    if T < 0: yy, xx = np.mgrid[0:sh[0], 0:sh[1]].astype(np.float32); t = np.clip((np.hypot(xx - 575 * k, (yy - 165 * k) * .8) / k - 38) / 62, 0, 1); e = e * t * t * (3 - 2 * t)          # a hanging ear thins out where it grew from the head
    e = peek * e[..., None]; x0, x1 = min(p[0] for p in o['ear']) - 10, max(p[0] for p in o['ear']) + 25; y0, y1 = min(p[1] for p in o['ear']) - 5, max(p[1] for p in o['ear']) + 15
    save(put(e, k, .4, x0, y0, (x1 - x0) * .4, (y1 - y0) * .4, 0, 0, 2.5), f'{name}-ear'); print('  ear', [round((v) * .4, 1) for v in (x1 - x0, y1 - y0, o['root'][0] - x0, o['root'][1] - y0)])
    # the charm from the collar
    m = charm(sh)
    ys, xs = np.where(m > .02); x0, x1, y0, y1 = xs.min() / k, xs.max() / k, ys.min() / k, ys.max() / k; save(put(peek * m[..., None], k, .3, x0, y0, (x1 - x0) * .3, (y1 - y0) * .3, 0, 0, 3), f'{name}-charm'); print('  charm', [round(v * .3, 1) for v in (x1 - x0, y1 - y0)])
    # a ring of the same fur to go round the picture
    body = peek[round(150 * k):round(330 * k), round((o['mid'] - 60) * k):round((o['mid'] + 60) * k)].reshape(-1, 4); body = body[body[:, 3] > 250][:, :3]; body = body[np.argsort(body.sum(1))]; rnd = np.random.default_rng(5); q = 4; ring = Image.new('RGBA', (520 * 2, 520 * 2)); from PIL import ImageDraw; dr = ImageDraw.Draw(ring)
    for lay in range(3):
        for i in range(5200):
            t = rnd.uniform(0, 6.2832); u = rnd.uniform(-1, 1) * (1 - .12 * lay); r = 172 * 2 + u * 21; light = .52 - .34 * np.sin(t + .7) * .6 - .30 * u * u + rnd.normal(0, .10) + (.05 * lay); c = body[int(np.clip(light, .01, .99) * (len(body) - 1))]; a = t + 1.5708 + u * .75 + rnd.normal(0, .16); l = rnd.uniform(16, 32); x, y = 520 + r * np.cos(t), 520 + r * np.sin(t); dx, dy = np.cos(a) * l, np.sin(a) * l; nx, ny = -np.sin(a) * 1.9, np.cos(a) * 1.9
            dr.polygon([(x + nx, y + ny), (x - nx, y - ny), (x + dx, y + dy)], fill=(*c.astype(int), 255))
    ring = ring.resize((390, 390), Image.LANCZOS); ring.save(out / f'{name}-ring.webp', quality=90, method=6)
