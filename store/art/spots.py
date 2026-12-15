# The three small pictures under the street: the mail, the scrollers, the phone. Clear backgrounds, cut off at the bottom edge.
from kit import *
mark='data:image/png;base64,'+base64.b64encode(open(HERE+'../../assets/tbi-mark.png','rb').read()).decode()
def heart(x,y,s,c): return path(f'M {x} {y+26*s} C {x-44*s} {y-6*s} {x-26*s} {y-36*s} {x} {y-14*s} C {x+26*s} {y-36*s} {x+44*s} {y-6*s} {x} {y+26*s} Z',c,6)
def envelope(x,y,s,r,c='#fff'): return g(rect(-50,-32,100,64,c,7,6),path('M -47 -28 L 0 8 L 47 -28','none',6),transform=f'translate({x} {y}) rotate({r}) scale({s})')
# mail
m=[envelope(92,118,1.0,-18,'#fffdf6'),envelope(604,92,1.15,14,'#bdeffb'),envelope(640,262,.8,-12,'#fffdf6'),path('M 30 196 q 26 -10 44 -30','none',6),path('M 566 168 q -16 16 -22 38','none',6)]
m+= [path('M 118 290 L 350 120 L 582 290 L 582 560 L 118 560 Z','#1f8fc9',9),g(rect(176,66,348,440,'#fffdf6',8,6),f'<image href="{mark}" x="200" y="90" width="82" height="82"/>',line(304,112,492,112,11),line(304,148,440,148,7,'#8b8590'),rect(200,196,300,120,'#57c9f0',6,4),path('M 203 313 L 203 268 L 262 236 L 310 276 L 372 226 L 497 296 L 497 313 Z','#7ad69a',6),circ(452,228,16,'#ffd91f',5),line(200,346,500,346,7,'#8b8590'),line(200,374,470,374,7,'#8b8590'),transform='rotate(-2 350 290)'),
  path('M 118 296 L 350 452 L 582 296 L 582 580 L 118 580 Z','#57c9f0',9),path('M 118 580 L 312 428 M 582 580 L 388 428','none',7)]
# scrollers
def scroller(x,y,coat,hair,skin,style,case,s,tilt=0):
    return g(person(0,0,coat,hair,skin,1,0,style,'none').replace('stroke-width="6"','stroke-width="3.7"').replace('stroke-width="13"','stroke-width="11"'),path('M -27 -66 Q -34 -40 -10 -40','none',13),path('M 27 -66 Q 34 -40 10 -40','none',13),path('M -27 -66 Q -34 -40 -12 -40','none',7,coat),path('M 27 -66 Q 34 -40 12 -40','none',7,coat),g(rect(-15,-80,30,48,case,3.7,6),circ(-6,-71,3,INK,0)),circ(-15,-42,7,skin,3),circ(15,-42,7,skin,3),transform=f'translate({x} {y}) rotate({tilt}) scale({s})')
def bubble(x,y,inner,c='#fffdf6',tail=1): return g(path(f'M {-18*tail} 30 L {-34*tail} 62 L {12*tail} 36','#fffdf6' if c=='#fffdf6' else c,7),ell(0,0,50,40,c,7),path(f'M {-16*tail} 28 L {10*tail} 34','none',10,c),inner,transform=f'translate({x} {y})')
f=[scroller(168,640,'#ffd91f','#1a1414','#8d5a3b','afro','#e9141d',2.5,-3),scroller(372,668,'#57c9f0','#f47fb4','#e7b08a','beehive','#fffdf6',2.5,2),scroller(580,650,'#ff6a3d','#5b3a1e','#c98552','beanie','#7ad69a',2.5,-2),scroller(790,664,'#b79bf0','#e8c15a','#f3cda6','long','#1a1414',2.5,3),
   bubble(262,120,heart(0,2,.72,'#e9141d')),bubble(486,104,path('M -18 4 L -4 18 L 20 -14','none',9,'#1f8fc9'),tail=-1),bubble(690,132,heart(0,2,.72,'#f47fb4')),bubble(896,214,path('M 0 -20 L 6 -6 L 21 -5 L 9 5 L 13 20 L 0 11 L -13 20 L -9 5 L -21 -5 L -6 -6 Z','#ffd91f',5))]
# phone
t=[]
d='M 96 470 C 40 470 30 520 70 524'
t.append(path('M 92 452 c -34 -10 -52 22 -28 34 c 26 12 40 -22 12 -26 c -32 -4 -50 28 -24 40 c 26 10 38 -20 12 -26 c -34 -4 -54 28 -30 42 c 24 12 40 -18 14 -26 c -30 -6 -56 20 -60 60','none',15)); t.append(path('M 92 452 c -34 -10 -52 22 -28 34 c 26 12 40 -22 12 -26 c -32 -4 -50 28 -24 40 c 26 10 38 -20 12 -26 c -34 -4 -54 28 -30 42 c 24 12 40 -18 14 -26 c -30 -6 -56 20 -60 60','none',6,'#f47fb4'))
t+= [path('M 108 520 Q 96 350 196 290 L 464 290 Q 564 350 552 520 Z','#f47fb4',9),rect(86,508,488,60,'#e2559a',9,12),rect(212,236,46,62,'#e2559a',8,8),rect(402,236,46,62,'#e2559a',8,8),
     path('M 88 246 Q 72 138 150 128 L 190 128 Q 214 168 330 168 Q 446 168 470 128 L 510 128 Q 588 138 572 246 L 470 246 Q 470 212 440 206 Q 330 226 220 206 Q 190 212 190 246 Z','#f47fb4',9),path('M 120 168 Q 134 148 160 150','none',8,'#ffd3e6'),
     circ(330,408,96,'#fffdf6',8),circ(330,408,36,'#ffd91f',7)]+[circ(330+67*math.cos(a),408+67*math.sin(a),13,'#57c9f0',5) for a in [math.radians(20+i*32) for i in range(10)]]
t+= [path('M 60 92 Q 34 66 36 30','none',8),path('M 100 78 Q 78 48 84 8','none',8),path('M 600 92 Q 626 66 624 30','none',8),path('M 560 78 Q 582 48 576 8','none',8)]
if __name__=='__main__':
    shoot([('spot-mail',700,560,sheet(700,560,''.join(m),False,8,.012,3),True),('spot-phones',960,560,sheet(960,560,''.join(f),False,8,.011,5),True),('spot-call',660,560,sheet(660,560,''.join(t),False,7,.012,9),True)])
    from PIL import Image
    s=Image.new('RGB',(2400,560),'#fff')
    for n,x,c in (('spot-mail',0,'#ffd682'),('spot-phones',720,'#f9c6da'),('spot-call',1700,'#bdeffb')):
        i=Image.open(f'{HERE}{n}.png').convert('RGBA'); b=Image.new('RGBA',i.size,c); b.alpha_composite(i); s.paste(b.convert('RGB'),(x,0))
    s.resize((1500,350),Image.LANCZOS).save(f'{HERE}spots-all.png')
