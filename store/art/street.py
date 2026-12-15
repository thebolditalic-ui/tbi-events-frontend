# One storefront, four signs, each louder than the last. Drawn for the top of the store, then swapped for plain boxes.
from kit import *
W,H=1050,1150; BASE=1000
def sky(base,bands,seed):
    random.seed(seed); o=[rect(-60,-60,W+120,H+120,base,0)]
    for y,c in bands:
        d=f'M -20 {y}'; x=-20
        while x<W+40: d+=f' q 60 {random.randint(-34,-8)} 130 {random.randint(-8,10)}'; x+=130
        o.append(path(d+f' L {W+60} {H+60} L -20 {H+60} Z',c,0))
    return ''.join(o)
def cloud(x,y,s,c='#fff'): return path(f'M {x} {y} c {-30*s} {-4*s} {-34*s} {-46*s} {4*s} {-46*s} c {4*s} {-44*s} {66*s} {-50*s} {78*s} {-12*s} c {30*s} {-26*s} {78*s} {-6*s} {72*s} {28*s} c {36*s} {2*s} {32*s} {36*s} {-2*s} {32*s} Z',c,7)
def hills(a,b,tower):
    return path('M -40 620 C 20 500 110 470 170 520 C 230 450 330 470 400 560 L 400 1010 L -40 1010 Z',a,7)+path('M 700 600 C 780 500 880 480 940 530 C 1000 500 1060 520 1100 580 L 1100 1010 L 700 1010 Z',b,7)+(g(line(82,500,96,320,7),line(146,500,132,320,7),line(114,486,114,300,7),line(90,400,138,400,6),line(94,350,134,350,6),line(96,320,132,320,6),line(96,320,96,290,5,'#e9141d'),line(132,320,132,290,5,'#e9141d'),line(114,300,114,272,5,'#e9141d')) if tower else '')
def neighbor(x,w,h,body,trim,door,glass,lit):
    y=BASE-h; s=[rect(x,y,w,h,body,8),path(f'M {x-10} {y+6} L {x-10} {y-24} L {x+w*.28} {y-24} L {x+w*.28} {y-48} L {x+w*.72} {y-48} L {x+w*.72} {y-24} L {x+w+10} {y-24} L {x+w+10} {y+6} Z',trim,8)]
    bx,by,bw,bh=x+w*.12,y+50,w*.76,h*.32; s.append(rect(bx,by,bw,bh,'#fff',7)); pw=bw/3
    for i in range(3): s.append(rect(bx+i*pw+9,by+11,pw-18,bh-22,lit if i==1 else glass,5))
    s.append(path(f'M {bx-9} {by+bh} L {bx+bw+9} {by+bh} L {bx+bw-4} {by+bh+20} L {bx+4} {by+bh+20} Z',trim,6)); gy=y+h*.6
    s.append(rect(x+w*.1,gy,w*.48,BASE-gy,'#fff6e6',6)); s+=[line(x+w*.1,gy+(BASE-gy)*k/4,x+w*.58,gy+(BASE-gy)*k/4,4) for k in (1,2,3)]
    s.append(path(f'M {x+w*.68} {BASE} L {x+w*.68} {gy+22} Q {x+w*.79} {gy-16} {x+w*.9} {gy+22} L {x+w*.9} {BASE} Z',door,6)); return g(*s)
def shop(face,trim,accent,glass,lit,awning=True,inside='#fff3b8'):
    s=[rect(215,470,620,530,face,9)]
    s.append(path('M 193 484 L 193 446 L 330 446 L 330 412 L 720 412 L 720 446 L 857 446 L 857 484 Z',trim,9)); s+=[rect(x,484,24,20,trim,6) for x in range(236,812,61)]
    for x in (252,714): s+=[path(f'M {x} 668 L {x} 566 Q {x+42} 520 {x+84} 566 L {x+84} 668 Z',lit if x==714 else glass,7),line(x+42,540,x+42,668,5),rect(x-10,668,104,16,trim,6)]
    s+=[rect(372,534,306,134,'#fff',8)]+[rect(372+i*102+12,547,78,108,(glass,lit,glass)[i],6) for i in range(3)]+[path('M 360 534 L 690 534 L 676 514 L 374 514 Z',accent,7),path('M 360 668 L 690 668 L 668 692 L 382 692 Z',accent,7)]
    s.append(rect(203,700,644,20,trim,7))
    for x in (248,622): s+=[rect(x,770,180,160,inside,8),rect(x,930,180,70,accent,8)]
    s+=[path('M 262 912 q 8 -56 34 -58 q 24 2 34 58 Z','#b79bf0',5),rect(344,872,60,40,'#57c9f0',5),circ(374,852,18,'#ff6a3d',5)]
    s+=[rect(640,884,34,30,'#e9141d',5),path('M 657 884 q -22 -42 0 -54 q 22 12 0 54 Z','#7ad69a',5),rect(700,884,34,30,'#1f8fc9',5),path('M 717 884 q -22 -42 0 -54 q 22 12 0 54 Z','#7ad69a',5),rect(756,884,34,30,'#ffd91f',5),path('M 773 884 q -22 -42 0 -54 q 22 12 0 54 Z','#7ad69a',5)]
    s+=[rect(466,762,118,238,trim,8),rect(482,778,86,130,inside,6),circ(566,930,7,INK,0)]
    if awning:
        n=10; w=592/n
        for i in range(n): s.append(path(f'M {229+i*w} 718 L {229+(i+1)*w} 718 L {217+(i+1)*616/n} 776 q {-30.8} 30 {-61.6} 0 Z',accent if i%2 else '#fff',7))
    return g(*s)
def ground(walk,street,lines): return path('M -60 998 L 1110 998 L 1110 1062 L -60 1062 Z',walk,8)+''.join(line(x,1003,x-30,1058,4,lines) for x in range(50,1100,132))+path('M -60 1062 L 1110 1062 L 1110 1210 L -60 1210 Z',street,8)+path('M -60 1112 L 1110 1106','none',8,'#ffd682',stroke_dasharray='70 46')
def wires(): return path('M -10 372 Q 520 424 1060 352','none',4)+path('M -10 398 Q 520 448 1060 380','none',4)
def bulbs(pts,r=10): return ''.join(circ(x,y,r,'#fff2a8',4) for x,y in pts)
def run(x1,y1,x2,y2,n): return [(x1+(x2-x1)*i/(n-1),y1+(y2-y1)*i/(n-1)) for i in range(n)]
def stars(pts,c='#fff2ae'): return ''.join(path(f'M {x} {y-11} L {x} {y+11} M {x-11} {y} L {x+11} {y}','none',5,c) for x,y in pts)

# 1. REGULAR: morning, a chalkboard on the sidewalk, one neighbor and her dog
a=[sky('#bdeffb',[(150,'#d8f7ff'),(300,'#fff3d9'),(430,'#ffe2b8')],3),circ(880,200,64,'#ffd91f',8),cloud(300,250,1.5),cloud(640,140,1.0),hills('#9ed9a2','#86cfa0',1),neighbor(-30,245,420,'#f47fb4','#fff6e6','#1f6fb5','#bfe9fb','#ffe66b'),neighbor(835,255,470,'#ffd91f','#f47fb4','#5b2a86','#bfe9fb','#ffe66b'),shop('#84dcc6','#fff3d9','#ff6a3d','#bfe9fb','#ffe66b'),wires(),ground('#e6dfd3','#6b6478','#b9ae9c')]
a.append(g(path('M 196 1074 L 226 770 L 604 770 L 634 1074','none',22),path('M 196 1074 L 226 770 L 604 770 L 634 1074','none',9,'#b97a3c'),path('M 206 750 L 618 750 L 640 1030 L 184 1030 Z','#c98f4e',9),path('M 236 778 L 590 778 L 606 1002 L 219 1002 Z','#24483f',7),
  text(413,914,'Regular',90,PF,'#fffdf2',400),path('M 296 952 q 60 20 118 2 q 60 -18 116 4','none',6,'#ffd682'),transform='translate(-26 22)'))
a+= [person(792,1024,'#e9141d','#1a1414','#8d5a3b',1.28,0,'afro'),path('M 822 966 Q 866 1010 900 998','none',5),dog(926,1030,'#f3cda6',1.15)]

# 2. ITALIC: noon, a painted sign swinging over the door, a few people looking up
b=[sky('#5ccbf1',[(140,'#86dbf7'),(290,'#b4ecfc'),(440,'#dcf7ff')],8),cloud(110,190,1.3),cloud(690,260,1.6),cloud(470,110,.9),hills('#7fce8f','#69c08a',1),neighbor(-30,245,420,'#f47fb4','#fff6e6','#1f6fb5','#8fdcf7','#ffe66b'),neighbor(835,255,470,'#ffd91f','#f47fb4','#5b2a86','#8fdcf7','#ffe66b'),shop('#6fd8c0','#fff3d9','#ff6a3d','#8fdcf7','#ffe66b',False),wires(),ground('#e6dfd3','#5d566e','#b9ae9c')]
b.append(g(path('M 180 706 L 870 706','none',24),path('M 180 706 L 870 706','none',10,'#8b8590'),circ(180,706,14,'#ffd91f',7),circ(870,706,14,'#ffd91f',7),line(318,712,330,786,8),line(742,712,726,742,8),
  g(rect(268,758,514,196,'#5b2a86',10,26),rect(290,780,470,152,'#fff3d9',7,14),text(518,900,'Italic',142,PF,INK,400,font_style='italic'),transform='rotate(-5 525 850)')))
b+= [person(96,1030,'#57c9f0','#ff8d2e','#f3cda6',1.28,0,'bob','one',-1),person(196,1038,'#fff3d9','#7a2320','#c98552',1.28,0,'long'),person(868,1034,'#ff6a3d','#1a1414','#e7b08a',1.28,0,'beanie','down',-1),person(966,1030,'#7ad69a','#5b3a1e','#5f3b26',1.28,0,'bun','one')]

# 3. BOLD: sunset, a whole marquee, a line down the block
c=[sky('#7c3aa0',[(130,'#c5478f'),(260,'#f1656f'),(390,'#ff9a55'),(480,'#ffc766')],5),circ(942,420,92,'#fff2ae',8),hills('#6a3a86','#7a4090',1),neighbor(-30,245,420,'#e2669f','#ffe7b8','#1f5fa0','#f7a0b0','#ffe66b'),neighbor(835,255,470,'#f0b62a','#e2669f','#5b2a86','#f7a0b0','#ffe66b'),shop('#4fbcae','#ffe7b8','#e9141d','#f7a0b0','#ffe66b',False,'#ffe68a'),wires(),ground('#d9cbd9','#463a5c','#a893ad')]
c.append(g(path('M 138 560 L 912 560 L 948 800 L 102 800 Z','#e9141d',11),path('M 184 602 L 866 602 L 890 758 L 160 758 Z','#fffdf6',8),text(525,737,'Bold',174,PF,INK,900),bulbs(run(160,581,890,581,14)+run(136,779,914,779,15)+run(150,640,143,720,2)+run(900,640,907,720,2),11),
  path('M 525 440 l 22 50 l 54 6 l -40 37 l 11 54 l -47 -27 l -47 27 l 11 -54 l -40 -37 l 54 -6 Z','#ffd91f',8)))
ppl=[(64,'#ffd91f','#1a1414',0,'afro','down'),(158,'#57c9f0','#e8c15a',2,'bob','down'),(246,'#f47fb4','#7a2320',0,'hat','down'),(338,'#fff3d9','#1a1414',3,'long','down'),(430,'#7ad69a','#ff8d2e',2,'beanie','one'),(628,'#b79bf0','#f47fb4',1,'beehive','down'),(722,'#1f8fc9','#5b3a1e',4,'bob','down'),(814,'#ff6a3d','#f7f3ee',0,'bun','one'),(908,'#ffd91f','#1a1414',1,'bob','down'),(1000,'#57c9f0','#7a2320',3,'hat','down')]
c+= [person(x,1034+(i%2)*8,co,h,SKINS[k],1.26,0,st,ar,-1 if i%3==0 else 1) for i,(x,co,h,k,st,ar) in enumerate(ppl)]

# 4. BOLD ITALIC: night, a billboard on the roof, the whole neighborhood
d=[sky('#1f1650',[(180,'#33216f'),(330,'#54298c'),(450,'#8d3696')],9),path('M 60 1010 L 150 1010 L 10 -40 L -240 -40 Z','#fff2ae',0,opacity='.30'),path('M 990 1010 L 900 1010 L 1050 -40 L 1300 -40 Z','#fff2ae',0,opacity='.30'),path('M 150 1010 L 60 1010 L 250 -40 L 420 -40 Z','#fff2ae',0,opacity='.14'),path('M 900 1010 L 990 1010 L 800 -40 L 630 -40 Z','#fff2ae',0,opacity='.14'),stars([(60,120),(128,300),(990,250),(926,96),(40,430),(1010,420)]),hills('#2d1f5c','#33235f',1),neighbor(-30,245,420,'#b04f93','#e8cfae','#1f4f90','#ffe66b','#ffe66b'),neighbor(835,255,470,'#c98f2a','#b04f93','#4a2270','#ffe66b','#ffe66b'),shop('#2f8f95','#e8cfae','#e9141d','#ffe66b','#ffe66b',False,'#ffe68a')]
d+= [line(260,372,240,424,12),line(400,372,400,424,12),line(525,372,525,424,12),line(650,372,650,424,12),line(790,372,810,424,12),path('M 250 378 L 400 420 M 650 420 L 800 378','none',7)]
d.append(g(rect(134,26,782,352,'#e9141d',12,18),rect(172,64,706,276,'#ffd91f',8,8),text(520,190,'Bold',142,PF,INK,900,font_style='italic'),text(532,312,'Italic',142,PF,INK,900,font_style='italic'),
  bulbs(run(158,45,892,45,14)+run(158,359,892,359,14)+run(153,96,153,308,5)+run(897,96,897,308,5),11)))
d+= [g(path('M 160 590 L 890 590 L 916 760 L 134 760 Z','#e9141d',10),path('M 200 622 L 850 622 L 868 728 L 182 728 Z','#fffdf6',7),text(525,708,'TONIGHT: YOU',88,'Big Shoulders Display',INK,900,ls=4),bulbs(run(180,606,870,606,14)+run(160,744,890,744,15),9)),ground('#a592bb','#2a2046','#7d6b96')]
random.seed(21); ST=['bob','afro','long','hat','beanie','beehive','bun']
d+= [person(40+i*98,1026+(i%2)*10,COATS[(i*5+2)%9],HAIRS[(i*3+1)%8],SKINS[(i*2)%5],1.22,0,ST[(i*3)%7],('up','down','one','up','one')[i%5],-1 if i%2 else 1) for i in range(11)]
d+= [person(-6+i*118,1216+(i%2)*14,COATS[(i*4+6)%9],HAIRS[(i*5+3)%8],SKINS[(i*3+1)%5],1.5,0,ST[(i*2+4)%7],('one','up','down','up','down')[i%5],1 if i%2 else -1) for i in range(10)]
for i in range(60):
    x,y=random.randint(10,1040),random.randint(395,900)
    if 120<x<930 and 560<y<790: continue                                      # keep it off the marquee
    col=random.choice(['#ffd91f','#f47fb4','#57c9f0','#7ad69a','#ff6a3d','#fffdf6'])
    d.append(el('rect',x=x,y=y,width=18,height=11,fill=col,stroke=INK,stroke_width=3,transform=f'rotate({random.randint(0,180)} {x} {y})'))
NAMES=['regular','italic','bold','bold-italic']
if __name__=='__main__':
    shoot([(f'street-{n}',W,H,sheet(W,H,''.join(s)),False) for n,s in zip(NAMES,(a,b,c,d))])
    from PIL import Image
    s=Image.new('RGB',(W*4+60,H),'#1e1b1b')
    for i,n in enumerate(NAMES): s.paste(Image.open(f'{HERE}street-{n}.png').convert('RGB'),(i*(W+20),0))
    s.resize((s.width*2//5,s.height*2//5),Image.LANCZOS).save(f'{HERE}street-all.png'); print(s.size)
