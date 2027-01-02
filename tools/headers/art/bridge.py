import sys; sys.path.insert(0,'/home/claude/work/hol')
from hb import *; from addmat import *
rng=np.random.default_rng(3); sc=start()
io=bump(mottle(mat('orange',lin('#D93A08'),.44,spec=.5,coat=.10,coat_rough=.28),.55,(2.6,2.6,.30),7,(.50,.36,.33)),60,.16,.006,6,(1,1,.35))
C0,C1=(506,934) if not cfg.get('phone') else (551,889)
boxx(-40,W+40,-30,180,-6,0,io,0)                                   # the plate behind everything
# the middle plate, framed and riveted, for the name
boxx(C0,C1,-30,188,0,5,io); boxx(C0,C0+15,-30,190,5,9,io); boxx(C1-15,C1,-30,190,5,9,io); boxx(C0-3,C1+3,179,195,4,12.5,io); boxx(C0+22,C1-22,192,201,2,9.5,io); boxx(C0+50,C1-50,199,207,1,7,io)
R=[]; RF=[]
for x in (C0+7.5,C1-7.5): R+=[(x,y) for y in np.arange(4,178,13.5)]
domes(R,3.1,io,9); domes([(x,187) for x in np.arange(C0+6,C1,13.6)],3.2,io,12.5)
# on each side: bundles of sharp deco ribs that step down to a point, with riveted strips between them
rw=17.0; lens=[184,191,199,208,199,191,184]; gw=rw*len(lens); strip=35.
def side(sgn):
    x=C1 if sgn>0 else C0; first=True
    while -60<x<W+60:
        a,b=(x,x+strip) if sgn>0 else (x-strip,x); boxx(a,b,-30,186,0,3.2,io); boxx(a-1.5,b+1.5,178,189,2,8,io); cx=(a+b)/2
        domes([(cx+d,y) for d in (-10.2,10.2) for y in np.arange(6,176,13.5)],2.9,io,3.2); domes([(cx+d,183.5) for d in (-10.2,0,10.2)],2.7,io,8)
        x=b if sgn>0 else a
        for i,L in enumerate(lens):
            a=x+(i if sgn>0 else -(i+1))*rw; prism([(a,0),(a+rw,0),(a+rw-.6,2.2),(a+rw/2,10.5+.9*(3-abs(3-i))),(a+.6,2.2)],-30,L,io,.5)
        x=x+sgn*gw
side(1); side(-1)
sun((.84,.46,-.42),5.0,(1,.95,.86),1.2); area((6,-7,2),(5,4),55,(.75,.86,1),(0,0,-1)); world((.74,.85,1),.34)
render()
