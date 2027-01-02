"""The Bold Italic script with FROCK FLOCK under it and a parrot on the "l" of Italic, all in one picture, so the bird is in the same spot at
every size. The lettering is the logo's own. 720 x 336; the top 68 rows are only for the bird."""
import asyncio, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from parrots import side, put
from flock import claw, small
S = 4; T = 68; ART = '/home/claude/work/fw/build/art/'
src = Image.open('/home/claude/work/fw/hz_logo.webp').convert('RGBA'); a = np.array(src).astype(float)
DARK = np.array([31, 4, 13.]); CREAM = np.array([255, 241, 205.])
t = np.clip((a[..., 0] - 12) / (246 - 12), 0, 1)[..., None]; b = a.copy(); b[..., :3] = DARK * (1 - t) + CREAM * t; b[186:] = 0
img = Image.fromarray(b.astype('uint8'), 'RGBA').resize((720 * S, 268 * S), Image.LANCZOS)
# FROCK FLOCK in the lettering of SAN FRANCISCO (Saul, Jan. 2, 2027: "the letter spacing on frock flock is far"). The F, R, O and C are cut from the site's
# own logo, TBI-Logo.png, at their own size and height on the page. It has no L or K, so those are drawn here with its stroke: 17 for a stem, 15 for an arm,
# 71 tall. No open typeface is the same; until round 131 it was Source Sans 3, which is thinner, with the wide spacing of HOROSCOPES on top. Every number
# is in pixels of TBI-Logo.png, which is 1509 wide. FIT is the gap after each letter: SAN FRANCISCO has 15 to 28 between letters, and 63 between the words.
LOGO = np.array(Image.open('TBI-Logo.png'))[..., 3].astype(float); TOP, BOT, MID, Q = 424, 495, 793.5, 4
CUT = {'F': (590, 648), 'R': (660, 729), 'C': (910, 984), 'O': (1204, 1286)}   # where each one is, with a little room around it
FIT = [22, 19, 19, 27, 59, 22, 14, 19, 27]
def cut(ch):
    x0, x1 = CUT[ch]; g = np.clip((LOGO[415:505, x0:x1] - 40) / 175, 0, 1); c = np.where((g > .5).any(0))[0]; g = g[:, max(0, c[0] - 1):c[-1] + 2]
    return Image.fromarray((g * 255).astype('uint8')).resize((g.shape[1] * Q, 90 * Q), Image.LANCZOS), c[-1] + 1 - c[0]
def drawn(ch):
    w = {'L': 46, 'K': 62}[ch]; k = 4 * Q; g = Image.new('L', ((w + 2) * k, 90 * k), 0); d = ImageDraw.Draw(g); y = TOP - 415
    poly = lambda *p: d.polygon([((a + 1) * k, (b + y) * k) for a, b in p], fill=255)
    poly((0, 0), (17, 0), (17, 71), (0, 71))
    if ch == 'L': poly((0, 56), (w, 56), (w, 71), (0, 71))
    else: poly((37.2, 0), (59.2, 0), (17, 50), (8, 50), (8, 34.6)); poly((33.6, 30.3), (62, 71), (40.4, 71), (21.6, 44.5))
    return g.resize(((w + 2) * Q, 90 * Q), Image.LANCZOS), w
G = [cut(ch) if ch in CUT else drawn(ch) for ch in 'FROCKFLOCK']; w = sum(a[1] for a in G) + sum(FIT); x = MID - w / 2
m = Image.new('L', (1509 * Q, 562 * Q), 0)
for (g, gw), gap in zip(G, FIT + [0]): m.paste(g, (round((x - 1) * Q), 415 * Q), g); x += gw + gap
m = m.resize((720 * S, round(562 * 720 * S / 1509)), Image.LANCZOS); m = m.crop((0, 0) + img.size); w = w * 720 * S / 1509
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
o = o.resize((720, 268 + T), Image.LANCZOS); NAME = os.environ.get('NAME', 'logo-flock'); o.save(f'../out/{NAME}.webp', quality=92, method=6); v = Image.new('RGBA', o.size, (10, 60, 45, 255)); v.alpha_composite(o); v.resize((1440, 2 * (268 + T)), Image.LANCZOS).save(f'../out/{NAME}-view.png'); print(o.size, 'word %.1f wide' % (w / S))
