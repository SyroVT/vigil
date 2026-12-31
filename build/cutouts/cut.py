# Cuts a picture drawn on flat green out of its background. Needs Pillow and numpy.
#   python3 cut.py in.png out.webp width [x,y,w,h] [-x,y,w,h ...]     keeps one box, and rubs out any box with a minus. Width 0 keeps the size.
import sys, numpy as np
from PIL import Image
src, out, width, *box = sys.argv[1:]
a = np.asarray(Image.open(src).convert('RGB')).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
over = g - np.maximum(r, b)                       # how green a pixel is beyond anything in the drawing
alpha = np.clip(1 - (over - 24) / 130, 0, 1); alpha[over > 150] = 0
rgb = a.copy(); rgb[..., 1] = np.minimum(g, np.maximum(r, b) + 4)   # no green fringe on the ink
im = np.dstack([rgb, alpha * 255]).round().astype('uint8')
for q in sorted(box, key=lambda q: q[0] != '-'):
    x, y, w, h = map(int, q.lstrip('-').split(','))
    if q[0] == '-': im[y:y + h, x:x + w, 3] = 0
    else: im = im[y:y + h, x:x + w]
ys, xs = np.where(im[..., 3] > 20); im = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
p = Image.fromarray(im); width = int(width); p = p.resize((width, round(p.height * width / p.width)), Image.LANCZOS) if width else p
p.save(out, quality=92, method=6); print(out, p.size)
