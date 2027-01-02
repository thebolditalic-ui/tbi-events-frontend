"""The Frock Flock header (Saul, Jan. 1, 2027): the wild parrots from the site's own headers, perched on the pearls, and one on the "l" of Italic.
The birds are the ones in tools/headers/art/parrots.py and parrots_page.py. Four files for the theme, assets/tbi/fw/:
  flock-2.svg, flock-m.svg   the birds, behind the pearls (computers and tablets; phones)
  claws-2.svg, claws-m.svg   their feet once more, in front of the pearls, so they hold on
Browsers keep these for a year, so a changed file needs a new name here and in tbi-fw.css.
Everything is measured from the middle of the page, because the pearls are: a big pearl sits every 38px (28.8 on phones), 19, 57, 95... to
either side. The ones that hang upside down are all in front of the pearls."""
import re, sys
import parrots as P
from parrots import side, front, sleep, hang, put, G
from parrots_page import land, connor
H = 190; FEET = 105.6                      # the box, and where the feet are in it: 1.6px into the top of a big pearl (the strand starts at 100, its big pearls at 104)
def small(s): return re.sub(r'(\d+\.\d{2})\d+', r'\1', re.sub(r'\s*\n\s*', '', s)).replace(' opacity="1"', '')
foot = lambda x, y=-1: f'M{x} {y} q3.2 -4 6.4 0 q.6 5 -2 6 q-1.4 -2.6 -2.6 0 q-2.6 -1 -1.8 -6Z'
CLAW = {'side': foot(-3) + ' ' + foot(6), 'sleep': foot(-3) + ' ' + foot(7), 'front': 'M-12 -2 q3.4 -4.4 6.8 0 q.6 5.4 -2 6.4 q-1.4 -2.6 -2.8 0 q-2.8 -1 -2 -6.4Z M5.2 -2 q3.4 -4.4 6.8 0 q.6 5.4 -2 6.4 q-1.4 -2.6 -2.8 0 q-2.8 -1 -2 -6.4Z'}
def claw(kind, up=False): return f'<path d="{CLAW[kind]}"{" transform=" + chr(34) + "scale(1 -1)" + chr(34) if up else ""} fill="#A08F82" stroke="#4A3B33" stroke-width=".9"/>'
def bird(kind, look=0):
    if kind == 'side': return small(side(look=look)), claw('side')
    if kind == 'connor': return small(connor(look)), claw('side')
    if kind == 'front': return small(front(look)), claw('front')
    if kind == 'land': return small(land()), claw('front')
    if kind == 'sleep': return small(sleep()), claw('sleep')
    if kind == 'hang': return small(hang()), claw('side', True)
def sheet(w, h, birds, scale, name):
    """birds: (pose, look, x from the middle, flip, how far to drop it)"""
    defs, back, fore, seen = [], [], [], {}
    hung = []
    for kind, look, x, flip, drop in birds:
        k = (kind, look); up = kind == 'hang'; z = scale * (.93 if up else 1)
        if k not in seen: seen[k] = f'b{len(seen)}'; b, c = bird(kind, look); defs.append(('' if up else f'<g id="{seen[k]}">{b}</g>', f'<g id="{seen[k]}">{b if up else c}</g>'))
        u = f'<use href="#{seen[k]}" transform="translate({w / 2 + x:g} {FEET_ + drop:g}) scale({z * flip:.4g} {z:.4g})"/>'
        if up: hung.append(u)
        else: back.append(u); fore.append(u)
    shade = '<filter id="s" x="-5%" y="-20%" width="110%" height="150%"><feDropShadow dx="0" dy="1.6" stdDeviation="2.2" flood-color="#021510" flood-opacity=".55"/></filter>'
    head = f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'
    open(f'../out/{name}.svg', 'w').write(f'{head}<defs>{shade}{"".join(d[0] for d in defs)}</defs><g filter="url(#s)">{"".join(back)}</g></svg>')
    open(f'../out/{name.replace("flock", "claws")}.svg', 'w').write(f'{head}<defs>{shade if hung else ""}{"".join(d[1] for d in defs)}</defs>{"".join(fore)}<g filter="url(#s)">{"".join(hung)}</g></svg>')
big = lambda k: 19 + 38 * k               # the middle of a big pearl
if __name__ == '__main__':
    FEET_ = FEET
    D = [('side', -6, big(-19), 1, 0), ('side', 12, big(-18), -1, 0), ('hang', 0, big(-16), 1, 8), ('front', 8, big(-14), 1, 0), ('sleep', 0, big(-13), 1, 0), ('land', 0, big(-10), 1, 0), ('side', -14, big(-7), 1, 0),
         ('front', 12, big(5), 1, 0), ('side', 8, big(6), -1, 0), ('connor', -6, big(8), 1, 0), ('sleep', 0, big(10), -1, 0), ('side', -6, big(11), -1, 0), ('hang', 0, big(17), -1, 8),
         # only on wide screens
         ('front', -9, big(-22), 1, 0), ('side', 8, big(-24), 1, 0), ('side', 12, big(-26), -1, 0), ('connor', -6, big(-27), 1, 0), ('hang', 0, big(-29), -1, 8), ('land', 0, big(-31), 1, 0), ('sleep', 0, big(-33), 1, 0),
         ('side', 12, big(19), -1, 0), ('front', 8, big(20), 1, 0), ('side', -14, big(22), -1, 0), ('land', 0, big(25), 1, 0), ('sleep', 0, big(27), -1, 0), ('side', 8, big(28), 1, 0), ('side', 12, big(30), -1, 0), ('front', 12, big(32), 1, 0)]
    sheet(2560, H, D, .62, 'flock-2')
    FEET_ = 72.4; m = lambda k: 14.415 + 28.83 * k      # phones: the strand starts at 68 and its big pearls at 71
    M = [('hang', 0, -181, 1, 6), ('side', -6, m(-6), 1, 0), ('side', 12, m(-5), -1, 0), ('front', 8, m(-4), 1, 0),
         ('front', -9, m(3), 1, 0), ('connor', -6, m(4), 1, 0), ('side', 12, m(5), -1, 0), ('sleep', 0, m(6), -1, 0),
         ('sleep', 0, m(-9), 1, 0), ('land', 0, m(-11), 1, 0), ('side', 8, m(-13), 1, 0), ('side', 8, m(8), 1, 0), ('front', 12, m(9), 1, 0), ('hang', 0, m(11), -1, 6), ('side', -14, m(12), -1, 0)]
    sheet(860, 130, M, .47, 'flock-m')
