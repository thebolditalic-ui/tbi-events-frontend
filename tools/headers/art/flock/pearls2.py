"""The same strand of pearls with nothing behind it, so the birds' tails can hang between the pearls and the page."""
import runpy, numpy as np
from PIL import Image, ImageFilter
s = open('pearls_src.py').read(); s = s[:s.index("for k,c in (('white'")]; exec(compile(s, 'pearls', 'exec'))
rng = np.random.default_rng(7)
s2 = s[s.index('def strand('):].replace("a[yy>=CY,:,:3]=base; a[yy>=CY,:,3]=255", "pass")
exec(compile(s2, 'strand', 'exec')); rng = np.random.default_rng(7); o = strand(np.array((255, 255, 255.)), '../out/pearls.webp'); print(o.size)
