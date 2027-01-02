"""The Bold Italic script with FROCK WATCH under it, in the horoscopes logo's own layout."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np
src = Image.open('/home/claude/work/fw/hz_logo.webp').convert('RGBA'); a = np.array(src).astype(float)
DARK = np.array([31, 4, 13.]); CREAM = np.array([255, 241, 205.])
t = np.clip((a[..., 0] - 12) / (246 - 12), 0, 1)[..., None]
b = a.copy(); b[..., :3] = DARK * (1 - t) + CREAM * t
b[186:] = 0                                            # the old word comes off
S = 4
img = Image.fromarray(b.astype('uint8'), 'RGBA').resize((720 * S, 268 * S), Image.LANCZOS)
def word(txt, size, track):
    f = ImageFont.truetype('ss3-700.ttf', size); x = 0; P = []
    for i, ch in enumerate(txt): P.append((x, ch)); x += f.getlength(ch) + track
    return f, P, x - track
f, P, w = word('HOROSCOPES', 50.8 * S, 0); track = (446 * S - w) / 9     # same spacing as the original
f, P, w = word('FROCK WATCH', 50.8 * S, track)
x0 = (720 * S - w) / 2 + 17 * S                         # the script leans, so the word sits a hair right of middle, like the original
m = Image.new('L', img.size, 0); d = ImageDraw.Draw(m); base = 236 * S
for x, ch in P: d.text((x0 + x, base), ch, font=f, fill=255, anchor='ls')
out = m.filter(ImageFilter.MaxFilter(4 * S + 1)).filter(ImageFilter.GaussianBlur(S * .6))
img.alpha_composite(Image.merge('RGBA', [Image.new('L', img.size, v) for v in (31, 4, 13)] + [out]))
img.alpha_composite(Image.merge('RGBA', [Image.new('L', img.size, v) for v in (255, 202, 95)] + [m]))
img = img.resize((1080, 402), Image.LANCZOS); img.save('../img/logo-frock-watch.webp', quality=92, method=6); img.save('logo.png'); print(img.size, 'word', round(w / S), 'track', round(track / S, 1))
