"""The Bold Italic script with FROCK FLOCK under it and a parrot on the "l" of Italic, all in one picture, so the bird is in the same spot at
every size. The lettering is from logo_src.py (the horoscopes logo's own layout). 720 x 336; the top 68 rows are only for the bird."""
import asyncio, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from parrots import side, put
from flock import claw, small
S = 4; T = 68; ART = '/home/claude/work/fw/build/art/'
src = Image.open('/home/claude/work/fw/hz_logo.webp').convert('RGBA'); a = np.array(src).astype(float)
DARK = np.array([31, 4, 13.]); CREAM = np.array([255, 241, 205.])
t = np.clip((a[..., 0] - 12) / (246 - 12), 0, 1)[..., None]; b = a.copy(); b[..., :3] = DARK * (1 - t) + CREAM * t; b[186:] = 0
img = Image.fromarray(b.astype('uint8'), 'RGBA').resize((720 * S, 268 * S), Image.LANCZOS)
def word(txt, size, track):
    f = ImageFont.truetype(ART + 'ss3-700.ttf', size); x = 0; P = []
    for ch in txt: P.append((x, ch)); x += f.getlength(ch) + track
    return f, P, x - track
f, P, w = word('HOROSCOPES', 50.8 * S, 0); track = (446 * S - w) / 9
f, P, w = word('FROCK FLOCK', 50.8 * S, track); x0 = (720 * S - w) / 2 + 17 * S; base = 236 * S
m = Image.new('L', img.size, 0); d = ImageDraw.Draw(m)
for x, ch in P: d.text((x0 + x, base), ch, font=f, fill=255, anchor='ls')
out = m.filter(ImageFilter.MaxFilter(4 * S + 1)).filter(ImageFilter.GaussianBlur(S * .6))
img.alpha_composite(Image.merge('RGBA', [Image.new('L', img.size, v) for v in (31, 4, 13)] + [out])); img.alpha_composite(Image.merge('RGBA', [Image.new('L', img.size, v) for v in (255, 202, 95)] + [m]))
al = np.array(img)[..., 3]; X0, X1 = 636 * S, 682 * S; rows = np.where((al[:, X0:X1] > 128).any(1))[0]; top = rows[0]; cols = np.where(al[top + 5 * S, X0:X1] > 128)[0]; lx = (X0 + cols[0] + X0 + cols[-1]) / 2 / S; ly = top / S
print('top of the l: x %.1f (%.1f to %.1f), y %.1f' % (lx, (X0 + cols[0]) / S, (X0 + cols[-1]) / S, ly))
K, BX, BY = 1.19, lx + float(sys.argv[1] if len(sys.argv) > 1 else 0), ly + T + 3.2
def svg(body): return f'<svg xmlns="http://www.w3.org/2000/svg" width="720" height="{268 + T}" viewBox="0 0 720 {268 + T}">{body}</svg>'
back = svg('<filter id="s" x="-30%" y="-20%" width="160%" height="150%"><feDropShadow dx="0" dy="3" stdDeviation="5" flood-color="#021510" flood-opacity=".55"/></filter><g filter="url(#s)">' + put(small(side(look=10)), BX, BY, K, -1) + '</g>'); fore = svg(put(claw('side'), BX, BY, K, -1))
async def draw():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); r = []
        for s in (back, fore):
            g = await b.new_page(viewport={'width': 720, 'height': 268 + T}, device_scale_factor=S); await g.set_content(f'<body style="margin:0;background:transparent">{s}</body>'); n = f'/tmp/lb{len(r)}.png'; await g.screenshot(path=n, omit_background=True); r.append(Image.open(n).convert('RGBA'))
        await b.close(); return r
bk, fr = asyncio.run(draw()); o = Image.new('RGBA', (720 * S, (268 + T) * S), (0, 0, 0, 0)); o.alpha_composite(bk); o.alpha_composite(img, (0, T * S)); o.alpha_composite(fr)
o = o.resize((720, 268 + T), Image.LANCZOS); o.save('../out/logo-flock.webp', quality=92, method=6); v = Image.new('RGBA', o.size, (10, 60, 45, 255)); v.alpha_composite(o); v.resize((1440, 2 * (268 + T)), Image.LANCZOS).save('../out/logo-view.png'); print(o.size)
