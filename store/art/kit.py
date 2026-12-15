# Shared drawing kit for the store's pictures: fat wobbly ink lines, flat color, a little paper grain.
#
# To redraw: pip install playwright pillow, then python3 street.py && python3 spots.py && python3 export.py
# Fonts go in fonts/ next to this file, from npm: @fontsource/playfair-display (400, 700, 900, plus italics, latin woff2),
# @fontsource/big-shoulders-display (900), @fontsource/overpass (900) and @fontsource/limelight (400).
import base64, os, random, sys
from lib import *
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; F=HERE+'fonts/'
def face(fam,f,w=400,st='normal'): return f"@font-face{{font-family:'{fam}';font-weight:{w};font-style:{st};src:url(data:font/woff2;base64,{base64.b64encode(open(F+f,'rb').read()).decode()}) format('woff2')}}"
FONTS=''.join([face('Playfair Display',f'playfair-display-latin-{w}-{s}.woff2',w,s) for w in (400,700,900) for s in ('normal','italic')]+[face('Big Shoulders Display','big-shoulders-display.woff2',900),face('Overpass','overpass.woff2',900),face('Limelight','limelight.woff2')])
PF='Playfair Display'
def sheet(w,h,body,grain=True,wob=9,freq=.011,seed=7):
    defs=f'''<defs><filter id="w" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="{freq}" numOctaves="2" seed="{seed}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="{wob}" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="gr" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .5 -.12"/></filter></defs>'''
    return f'<!doctype html><html><head><meta charset="utf-8"><style>{FONTS}body{{margin:0;background:transparent}}svg{{display:block}}</style></head><body><svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{defs}{g(body,filter="url(#w)")}{el("rect",width=w,height=h,filter="url(#gr)",opacity=".10") if grain else ""}</svg></body></html>'
def shoot(jobs,scale=1):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b=p.chromium.launch()
        for name,w,h,html,clear in jobs:
            pg=b.new_page(viewport={'width':w,'height':h},device_scale_factor=scale); pg.set_content(html); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(300)
            pg.screenshot(path=f'{HERE}{name}.png',omit_background=clear); pg.close()
        b.close()
# ---- people, seen from far enough away that nobody needs a face
COATS=['#ffd91f','#f47fb4','#57c9f0','#ff6a3d','#7ad69a','#b79bf0','#e9141d','#fff3d9','#1f8fc9']; HAIRS=['#1a1414','#7a2320','#ff8d2e','#5b3a1e','#e8c15a','#f7f3ee','#f47fb4','#3a6fd0']; SKINS=['#e7b08a','#8d5a3b','#f3cda6','#c98552','#5f3b26']
def person(x,y,coat,hair,skin,s=1,hh=0,style='bob',arms='down',flip=1):
    o=[line(-11,26,-11,-22,9),line(11,26,11,-22,9)]
    if arms=='up': o+=[path('M -22 -84 Q -50 -104 -54 -150','none',20),path('M 22 -84 Q 50 -104 54 -150','none',20),path('M -22 -84 Q -50 -104 -54 -146','none',9,coat),path('M 22 -84 Q 50 -104 54 -146','none',9,coat),circ(-54,-156,9,skin,5),circ(54,-156,9,skin,5)]
    if arms=='one': o+=[path('M 22 -84 Q 50 -104 52 -150','none',20),path('M 22 -84 Q 50 -104 52 -146','none',9,coat),circ(52,-156,9,skin,5)]
    if style=='long': o.append(path(f'M -33 -70 C -46 -190 46 -190 33 -70 Z',hair,6))
    if style=='afro': o.append(circ(0,-134,46+hh/2,hair,6))
    o.append(path('M -31 -10 Q -36 -98 0 -102 Q 36 -98 31 -10 Z',coat,6)); o.append(circ(0,-124,23,skin,6))
    if style=='bob': o.append(path(f'M -28 -116 C -40 {-170-hh} 40 {-170-hh} 28 -116 C 18 -138 -14 -140 -28 -116 Z',hair,6))
    if style=='long': o.append(path('M -26 -118 C -34 -164 34 -164 26 -118 C 14 -136 -14 -136 -26 -118 Z',hair,6))
    if style=='afro': o.append(path('M -24 -122 C -20 -150 20 -150 24 -122 C 12 -134 -12 -134 -24 -122 Z',hair,0))
    if style=='beanie': o+=[path('M -27 -126 C -30 -172 30 -172 27 -126 Z',hair,6),path('M -30 -126 L 30 -126','none',13),path('M -29 -126 L 29 -126','none',5,'#fff3d9'),circ(0,-166,8,'#fff3d9',5)]
    if style=='hat': o+=[path('M -22 -134 L -18 -176 L 18 -176 L 22 -134 Z',hair,6),path('M -42 -134 L 42 -134','none',13),path('M -40 -134 L 40 -134','none',4,hair)]
    if style=='beehive': o.append(path(f'M -27 -116 C -44 -150 -30 {-206-hh} 0 {-208-hh} C 30 {-206-hh} 44 -150 27 -116 C 16 -138 -14 -138 -27 -116 Z',hair,6))
    if style=='bun': o+=[circ(0,-166,14,hair,6),path('M -27 -118 C -36 -162 36 -162 27 -118 C 16 -138 -14 -138 -27 -118 Z',hair,6)]
    if arms=='down': o.append(line(9,-76,26,-44,6))
    return g(*o,transform=f'translate({x} {y}) scale({s*flip} {s})')
def dog(x,y,c='#c98552',s=1,flip=1):
    o=[line(-34,26,-34,-4,9),line(-18,26,-18,-4,9),line(20,26,20,-4,9),line(36,26,36,-4,9),path('M -46 -22 Q -66 -38 -60 -60','none',9),path('M -50 4 Q -54 -38 -8 -38 L 34 -38 Q 52 -30 48 4 Z',c,6),path('M 26 -30 Q 22 -78 56 -78 Q 72 -78 76 -62 L 96 -56 Q 98 -38 76 -38 Q 60 -28 48 -20 Z',c,6),path('M 38 -76 Q 26 -74 28 -46 Q 44 -46 48 -70 Z','#7a4a24',5),circ(94,-54,6,INK,0)]
    return g(*o,transform=f'translate({x} {y}) scale({s*flip} {s})')
