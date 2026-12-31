"""Makes the small flipbooks that bring a painting to life: an ear that twitches, a tail that swings, an eye that blinks.
Only the part that moves is bent, and the bend fades to nothing before the edge, so the first frame is the painting itself.

  python3 build/wallpapers/flip.py build/wallpapers/pets.json [name ...]      needs numpy, opencv-python-headless and pillow

Each entry: src, out, unit (how wide the painting is in the numbers used here), scale (pixels kept per unit) and parts:
  { name, box: [x, y, w, h], area: [[x, y], ...], pivot: [x, y], turn: [degrees per frame], soft }    bends the area around the pivot
  { name, box, area, shut: file, lid: [0..1 per frame], lean, soft }                                  draws another painting down over the area like an eyelid, lean is its tilt in degrees"""
import json, sys, cv2, numpy as np
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[2]
spec = json.loads(Path(sys.argv[1]).read_text())
for name, e in spec.items():
    if len(sys.argv) > 2 and name not in sys.argv[2:]: continue
    def load(f, k=None):
        i = Image.open(root / f).convert('RGBA'); s = e['unit'] * e['scale'] / i.width
        a = np.asarray(i.resize((round(i.width * s), round(i.height * s)), Image.LANCZOS)).astype(np.float32); a[..., :3] *= a[..., 3:] / 255; return a
    img, k = load(e['src']), e['scale']; H, W = img.shape[:2]
    for p in e['parts']:
        x, y, w, h = [round(v * k) for v in p['box']]; soft = p.get('soft', 10) * k; x, y = max(x, 0), max(y, 0); w, h = min(w, W - x), min(h, H - y)
        m = np.zeros((H, W), np.float32); cv2.fillPoly(m, [np.round(np.array(p['area'], np.float32) * k).astype(np.int32)], 1); m = cv2.GaussianBlur(m, (0, 0), soft)
        # nothing may move on the border of the box
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); far_ = lambda d, open_: d if not open_ else np.full_like(d, 1e6); edge = np.clip(np.minimum.reduce([far_(xx - x, x == 0), far_(yy - y, y == 0), far_(x + w - 1 - xx, x + w == W), far_(y + h - 1 - yy, y + h == H)]) / (8 * k), 0, 1); m *= edge * edge * (3 - 2 * edge); frames = []
        if 'shut' in p:
            other = load(p['shut']); a = np.radians(p.get('lean', 0)); down = yy * np.cos(a) - xx * np.sin(a); lo, hi = down[m > .5].min(), down[m > .5].max()
            for t in p['lid']: n = (m if t >= 1 else m * np.clip((lo + (hi - lo) * t - down) / (5 * k) + .5, 0, 1))[..., None]; frames.append(img * (1 - n) + other * n)
        else:
            px, py = np.array(p['pivot'], np.float32) * k; dx, dy = xx - px, yy - py; far = np.hypot(dx, dy); reach = far[m > .5].max(); lean = m * np.clip(far / (reach * .55), 0, 1) ** 1.2
            for deg in p['turn']:
                a = np.radians(-deg) * lean; c, s = np.cos(a), np.sin(a); u, v = (px + dx * c - dy * s).astype(np.float32), (py + dx * s + dy * c).astype(np.float32); frames.append(cv2.remap(img, u, v, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE))
        strip = np.concatenate([f[y:y + h, x:x + w] for f in frames], 1); al = np.clip(strip[..., 3:], 1e-3, 255); strip = np.concatenate([np.clip(strip[..., :3] * 255 / al, 0, 255), np.clip(strip[..., 3:], 0, 255)], -1).round().astype(np.uint8)
        out = Image.fromarray(strip); out = out if (strip[..., 3] < 255).any() else out.convert('RGB'); f = root / e['out'] / f"{name}-{p['name']}.webp"; f.parent.mkdir(parents=True, exist_ok=True); out.save(f, quality=90, method=6); print(f.name, out.size, f.stat().st_size // 1024, 'KB')
