# the flock on Victorian rooftops. Two ways: "line" (white houses, drawn in one ink, see-through where they are white, so they take the color of
# whatever is under them: the white menu on computers, the cream page on phones) and "paint" (little painted ladies that fade into it).
import math,re,subprocess,sys
import numpy as np
from PIL import Image
from scipy.ndimage import zoom
import parrots_page as Q
from parrots_page import *
INK='#1D4654'
PAL={'rose':('#F0A79E','#D06F68','#B9514C'),'butter':('#F6D583','#E0A443','#B87A22'),'sky':('#9FCBE0','#5B9ABC','#386F90'),'lilac':('#C7B5E0','#9279BC','#6B529A'),'sea':('#A8D8CE','#57A497','#35776C'),'peach':('#F6C29A','#DB8550','#B15F2E'),'cream':('#F8E9CB','#D3AE6C','#A27C3A'),'peri':('#AEBBE6','#6E80C4','#4A5A9E'),'coral':('#F2907E','#C9574A','#983A32')}
class Pen:
    def __init__(s,mode,pal='cream'): s.m=mode; s.wall,s.acc,s.dark=PAL[pal]; s.trim='#FFF9EC'; s.glass='#33566C'
    def p(s,d,role,w=.9,op=.6,cls=''):
        if s.m=='line':
            f={'glass':'#DCE6E8','none':'none','shade':'#F1F5F5'}.get(role,'#FFFFFF'); return f'<path d="{d}" fill="{f}" stroke="{INK}" stroke-width="{w}" stroke-opacity="{op}" stroke-linejoin="round" stroke-linecap="round"/>'
        f={'wall':s.wall,'acc':s.acc,'dark':s.dark,'trim':s.trim,'glass':s.glass,'none':'none','shade':s.acc}[role]
        if role=='none': return f'<path d="{d}" fill="none" stroke="{s.dark}" stroke-width="{w}" stroke-opacity="{min(1,op*.9)}" stroke-linejoin="round" stroke-linecap="round"/>'
        return f'<path d="{d}" fill="{f}" stroke="{s.dark}" stroke-width="{w*.8}" stroke-opacity="{.55 if role!="glass" else .9}" stroke-linejoin="round"/>'
R=lambda x,y,w,h: f'M{x} {y}h{w}v{h}h{-w}Z'
arch=lambda x,y,w,h: f'M{x} {y+h}V{y+w/2}A{w/2} {w/2} 0 0 1 {x+w} {y+w/2}V{y+h}Z'
def win(P,x,y,w,h,round_=True,hood=True,two=False):
    o=P.p((arch if round_ else R)(x-2,y-2,w+4,h+3.5),'trim',.8,.6)+P.p((arch if round_ else R)(x,y,w,h),'glass',.9,.8)
    o+=P.p(f'M{x} {y+h*.52}H{x+w}'+(f'M{x+w/2} {y+(w/2 if round_ else 0)*.1}V{y+h}' if two else ''),'none',.9,.75) if P.m=='line' else f'<path d="M{x} {y+h*.52}H{x+w}'+(f'M{x+w/2} {y}V{y+h}' if two else '')+f'" stroke="{P.trim}" stroke-width="1.3" fill="none"/>'
    if P.m=='paint': o+=f'<path d="M{x+1.2} {y+h*.5}L{x+w*.55} {y+2.4}" stroke="#8FB6C6" stroke-width="1.1" opacity=".7"/>'
    o+=P.p(R(x-3.4,y+h+1.2,w+6.8,2.4),'trim',.8,.6)
    if hood: o+=P.p(f'M{x-3.6} {y+w*.42}C{x-3.6} {y-w*.34-2} {x+w*.3} {y-w*.2-4.4} {x+w/2} {y-w*.2-4.6}C{x+w*.7} {y-w*.2-4.4} {x+w+3.6} {y-w*.34-2} {x+w+3.6} {y+w*.42}','none',1.2,.8)
    return o
def siding(P,x,y0,y1,w,step=5): return P.p(''.join(f'M{x} {y}H{x+w}' for y in np.arange(y0,y1,step)),'none',.6,.26)
def scales(P,rows,cx,top,slope,step,op=.45):   # fish-scale shingles in a gable
    d=''
    for i,y in enumerate(rows):
        half=(y-top)*slope-3
        if half<4: continue
        n=int(half*2/step); x0=cx-n*step/2+(step/2 if i%2 else 0)-(step/2 if i%2 else 0)
        for k in range(n): d+=f'M{x0+k*step:.1f} {y}q{step/2} {step*.72} {step} 0'
    return P.p(d,'none',.75,op)
def rays(P,cx,cy,r0,r1,n,a0=180,a1=360,w=.9,op=.6): return P.p(''.join(f'M{cx+r0*math.cos(math.radians(a)):.1f} {cy+r0*math.sin(math.radians(a)):.1f}L{cx+r1*math.cos(math.radians(a)):.1f} {cy+r1*math.sin(math.radians(a)):.1f}' for a in np.linspace(a0,a1,n)),'none',w,op)
def chimney(P,x,y,h=34): return P.p(R(x,y+3,8,h),'acc',1.2,.9)+P.p(R(x-2,y,12,3.6),'trim',1.2,.9)+P.p(f'M{x} {y+9}h8M{x} {y+13}h8','none',.7,.45)
def queen(P):   # Queen Anne: a steep gable with a sunburst, a bay on the left
    o=siding(P,0,66,150,80).join([P.p('M0 150V50H80V150Z','wall',1.5,.95),''])
    o+=P.p('M0 52L40 6L80 52Z','shade',.9,.5)+scales(P,[26,32,38,44,50],40,5,.86,6.4)
    o+=win(P,34.5,29,11,17,two=True,hood=False)+win(P,23.5,36.5,6,9.5,False,False)+win(P,50.5,36.5,6,9.5,False,False)
    o+=P.p('M-5 48.5L37 2V-3H43V2L85 48.5V54H76.5L40 12.5L3.5 54H-5Z'.replace('M-5','M-5'),'trim',1.5,.95)+rays(P,40,20,3,8.2,7,205,335)+P.p('M31.5 21.6H48.5','none',1.1,.8)
    o+=P.p(R(-4,54,88,5),'trim',1.2,.85)+P.p(''.join(R(x,59,2.8,3.6) for x in np.arange(0,80,6.3)),'trim',.7,.6)
    o+=P.p('M5 68H47V104H5Z','trim',1,.7)+P.p('M13.5 68V104M38.5 68V104','none',.9,.6)+win(P,7,73,4.6,22,False,False)+win(P,16.5,72,8.4,23,False,False)+win(P,27.4,72,8.4,23,False,False)+win(P,40.5,73,4.6,22,False,False)+win(P,57,73,11,23)
    return o+P.p('M33.5 -3.4H46.5V1H33.5Z','trim',1.4,.95)
def ital(P,crest=True):   # Italianate: a flat, heavy cornice on brackets
    o=P.p('M0 150V10H80V150Z','wall',1.5,.95)+siding(P,0,28,150,80)
    if crest: o+=P.p('M24 1C27 -10 53 -10 56 1Z','trim',1.5,.95)+rays(P,40,1,2.5,6.2,7,200,340)
    o+=P.p(R(-1,9,82,13),'acc' if P.m=='paint' else 'shade',.9,.6)+P.p(''.join(R(x,13,6.4,5.4) for x in (8,20.6,36.8,53,65.6)),'trim',.7,.55)
    o+=P.p(''.join(f'M{x} 7H{x+4}V19C{x+4} 22 {x+1} 22.6 {x} 20Z' for x in (1,16,29.4,46.6,60,75)),'trim',.9,.75)
    o+=P.p('M-6.5 0H86.5V4.4C84 5 83 7.4 82 9.4H-2C-3 7.4 -4 5 -6.5 4.4Z','trim',1.5,.95)+P.p('M-6 4.4H86','none',.8,.6)
    o+=P.p(R(-1,24,82,2.2),'trim',.8,.6)
    for x,w in ((9,10.5),(32.5,15),(60.5,10.5)): o+=win(P,x,36,w,27,True,True,w>12)
    for x,w in ((9,10.5),(32.5,15),(60.5,10.5)): o+=win(P,x,80,w,27,True,True,w>12)
    return o+P.p(''.join(R(x,y,4 if i%2 else 5.6,5) if x==0 else R(80-(4 if i%2 else 5.6),y,4 if i%2 else 5.6,5) for x in (0,80) for i,y in enumerate(range(28,110,5))),'trim',.6,.35)
def stick(P):   # Stick style: a little gable over the bay, a flat cornice beside it
    o=P.p('M0 150V32H80V150Z','wall',1.5,.95)+siding(P,0,44,150,80)
    o+=P.p(R(50,33,31,10),'acc' if P.m=='paint' else 'shade',.9,.55)+P.p(''.join(f'M{x} 31H{x+3.6}V42C{x+3.6} 44.6 {x+1} 45 {x} 43Z' for x in (54,65,76)),'trim',.8,.7)+P.p('M50 27H86V31C84 31.6 83 33.4 82.4 35H50Z','trim',1.5,.95)
    o+=P.p('M0 32L24 4L48 32Z','shade',.9,.5)+rays(P,24,31,7,19,9,196,344,1,.6)+P.p('M17 32A7 7 0 0 1 31 32Z','trim',.9,.7)
    o+=P.p('M-5 30L21 1V-3H27V1L53 30V35H45L24 10.5L3 35H-5Z','trim',1.5,.95)+P.p(R(-4,35,56,4.4),'trim',1.1,.85)
    o+=P.p('M2 40H46V112H2Z','trim',1,.7)+P.p('M2 82H46M6 86H21V98H6ZM27 86H42V98H27Z','none',.8,.5)+win(P,7,47,13,28,False,False,True)+win(P,28,47,13,28,False,False,True)+win(P,58,54,13,26)
    return o+P.p('M17.5 -3.4H30.5V1H17.5Z','trim',1.4,.95)
def tower(P):   # a round corner tower under a witch's hat, a gable behind it
    o=P.p('M0 150V60H88V150Z','wall',0,0)+P.p('M34 150V54H88V150Z','wall',1.5,.95)+siding(P,34,68,150,54)
    o+=P.p('M33 54L60 25L87 54Z','shade',.9,.5)+scales(P,[42,48,53],60,24,.84,6)+win(P,55.5,39,9,12,True,False)
    o+=P.p('M30 51L57 21V17H63V21L90 51V56H82L60 32L38 56H30Z','trim',1.5,.95)+P.p(R(36,56,52,4.6),'trim',1.1,.8)+win(P,58,71,13,26)
    o+=P.p('M56.5 16.6H63.5V21H56.5Z','trim',1.3,.95)
    o+=P.p('M0 150V46H41V150Z','wall',1.5,.95)+siding(P,0,62,150,41)
    o+=P.p('M22 0C24 17 33 31 46.5 39.5V44H-2.5V39.5C11 31 20 17 22 0Z','dark' if P.m=='paint' else 'shade',1.5,.95)
    o+=P.p('M19.4 15q2.6 2.2 5.2 0M16.4 22q2.8 2.4 5.6 0t5.6 0M12 29q2.5 2.4 5 0t5 0 5 0 5 0M6 36q2.7 2.6 5.3 0t5.3 0 5.3 0 5.3 0 5.3 0 5.3 0','none',.8,.5) if P.m=='line' else f'<path d="M16.4 22q2.8 2.4 5.6 0t5.6 0M12 29q2.5 2.4 5 0t5 0 5 0 5 0M6 36q2.7 2.6 5.3 0t5.3 0 5.3 0 5.3 0 5.3 0 5.3 0" stroke="#fff" stroke-opacity=".35" stroke-width=".9" fill="none"/>'
    o+=P.p(R(-1,44,46,4.6),'trim',1.2,.9)+P.p('M4 53q4.5 5 9 0t9 0 9 0 9 0','none',.9,.6)+win(P,6.5,62,6,25,True,False)+win(P,17,61,10,26,True,False)+win(P,31.5,62,6,25,True,False)
    return o+P.p('M22 1V-7','none',1.6,.95)+P.p('M19.8 -6.6a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0Z','trim',1.2,.95)
T=dict(A=queen,B=ital,C=stick,D=tower)
def house(mode,t,x,w,top,pal,flip=False,chim=None,**k):
    P=Pen(mode,pal); s=w/(80 if t!='D' else 88); g=(chimney(P,*chim) if chim else '')+T[t](P,**k); W=80 if t!='D' else 88
    return f'<g transform="translate({x+(w if flip else 0):.1f} {top}) scale({-s if flip else s:.4f} {s:.4f})">{g}</g>'
def svg(body,x0,w,h=250,defs=''): return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{x0} 0 {w} {h}">{defs}{body}</svg>'
def shot(s,name,w): open(f'out/{name}.svg','w').write(s); subprocess.run(['python3','svg2png.py',f'out/{name}.svg',f'out/{name}.png',str(w),'250','2'],check=True); return np.array(Image.open(f'out/{name}.png').convert('RGBA')).astype(np.float32)/255
def sky(x0,w,far,cols=('#57B6D0','#8FD0D8','#CBE8E4')):
    d=f'<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{cols[0]}"/><stop offset=".55" stop-color="{cols[1]}"/><stop offset=".9" stop-color="{cols[2]}"/></linearGradient><filter id="f" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="20 8"/></filter></defs>'
    return svg(f'<rect x="{x0}" width="{w}" height="250" fill="url(#s)"/>{far}',x0,w,defs=d)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def compose(name,mode,x0,w,houses,birds,far='',fade=(190,214),S=.6,front=''):
    sk=shot(sky(x0,w,far),name+'_sky',w); ho=shot(svg(''.join(house(mode,*a,**k) for a,k in houses),x0,w),name+'_h',w); bi=shot(svg(''.join(put(p,x,y,(s if s else S),f) for p,x,y,f,s in birds)+front,x0,w),name+'_b',w)
    yy=np.mgrid[0:500,0:w*2][0]/2; g=np.random.default_rng(5); n=zoom(g.normal(0,1,(12,int(w/60)+4)),(510/9,(w*2+20)/(int(w/60)+1)),order=3)[:500,:w*2]*(3.2 if mode=='paint' else 0); f=1-ss(fade[0],fade[1],yy+n)
    A=ho[...,3]; C=np.where(A[...,None]>0,ho[...,:3]/np.maximum(A[...,None],1e-4)*1,1) if False else ho[...,:3]
    ink=np.array([int(INK[i:i+2],16)/255 for i in(1,3,5)],np.float32); sa=(1-A)*(1-ss(fade[1]+1,fade[1]+5,yy))   # no sky below the street
    if mode=='line': ia=np.clip((1-C[...,0])/(1-ink[0]),0,1)*A*f; hc=np.broadcast_to(ink,C.shape); ha=ia
    else: ha=A*f; hc=C
    al=sa+ha*1; col=(sk[...,:3]*sa[...,None]+hc*ha[...,None])/np.maximum(al[...,None],1e-4)
    ba=bi[...,3:4]; oa=ba[...,0]+al*(1-ba[...,0]); oc=(bi[...,:3]*ba+col*(al*(1-ba[...,0]))[...,None])/np.maximum(oa[...,None],1e-4)
    im=Image.fromarray((np.dstack([oc,oa]).clip(0,1)*255).round().astype(np.uint8),'RGBA'); im.save(f'out/{name}.png'); return im
H=lambda t,x,w,top,pal,flip=False,**k: ((t,x,w,top,pal,flip),k)
CLOUD=lambda *e: '<g filter="url(#f)" fill="#F4FBFA">'+''.join(f'<ellipse cx="{a}" cy="{b}" rx="{c}" ry="{d}" opacity="{o}"/>' for a,b,c,d,o in e)+'</g>'
MID=[H('A',598,46,178,'sky'),H('B',644,42,183,'rose',crest=False),H('A',686,44,177,'butter'),H('C',730,46,179,'lilac'),H('B',776,42,184,'sea',crest=False),H('A',818,44,178,'peach'),H('B',862,26,181,'cream',crest=False)]
DESK=[H('B',-42,80,137,'peri'),H('A',38,84,122,'rose',chim=(58,2)),H('C',122,86,128,'sky'),H('B',208,76,139,'butter',crest=False),H('D',284,94,112,'lilac'),H('A',378,80,140,'peach',chim=(14,4)),H('B',458,70,157,'sea'),H('C',528,70,166,'cream',True)]+MID+[
 H('A',888,68,165,'peri'),H('B',956,76,153,'coral',crest=False),H('D',1032,90,120,'sea',True),H('C',1122,78,135,'butter'),H('A',1200,80,125,'lilac',chim=(56,4)),H('B',1280,88,139,'sky'),H('C',1368,82,128,'rose',True),H('A',1450,80,132,'cream')]
DB=[(side(),10,136,1,0),(sleep(),80.5,118.6,1,0),(hang(),189,169,1,0),(Q.front(-9),229,138.6,1,0),(side(look=12),266,138.6,-1,0),(land(),307.5,104.5,1,.58),(pigeon(),389.5,143.6,1,.56),(side(look=-14),418,136.6,1,0),(connor(-6),492,156.6,1,0),(Q.front(12),922,161.6,1,0),(side(look=8),980,152.6,1,0),(sleep(),1013,152.6,-1,0),(pigeon(),1060,137,1,.58),(side(look=-6),1145.4,131,1,0),(Q.front(6),1240,121.6,1,0),(hang(),1384,168,-1,0),(side(),1425,124.6,-1,0)]
# big screens: the same street, longer
LEFT=[H('A',-560,84,128,'cream'),H('B',-476,80,140,'rose'),H('D',-396,96,114,'butter',True),H('C',-300,88,132,'sea'),H('B',-212,80,144,'lilac',crest=False),H('A',-132,90,126,'sky',chim=(14,4))]
RIGHT=[H('B',1530,78,142,'peach',crest=False),H('D',1608,92,116,'peri'),H('A',1700,82,130,'rose',chim=(56,4)),H('C',1782,84,134,'butter',True),H('B',1866,76,143,'sky'),H('A',1942,58,138,'sea')]+[H('A',2000,84,128,'cream'),H('A',-618,58,138,'sea')]   # the last two close the seam where the picture repeats past 2560
WB=DB+[(side(look=6),-518,124.4,1,0),(Q.front(8),-458,139.6,1,0),(sleep(),-420,139.6,-1,0),(side(look=-8),-365.5,132.4,1,0),(connor(5),-190,143.6,1,0),(side(look=10),-156,143.6,-1,0),(land(),-87,122.2,1,.58),(Q.front(-7),1552,141.6,1,0),(side(look=5),1588,141.6,-1,0),(pigeon(),1671,133,-1,.58),(sleep(),1742,126.6,1,0),(side(look=-9),1841,130.6,-1,0),(hang(),1800,175,1,0),(Q.front(7),1886,142.6,1,0),(side(),1971,135.5,-1,0)]
# phones: 480 page pixels at .7, so the row has to fit between the two buttons and the first story
PH=[H('C',358,73,176,'sky'),H('A',431,56,181,'rose'),H('B',487,55,184,'butter',crest=False),H('C',542,56,173,'lilac',True),H('A',598,44,170,'sea'),H('B',642,40,174,'peach',crest=False),H('A',682,42,168,'sky'),H('C',724,44,170,'rose'),H('B',768,40,174,'cream',crest=False),H('A',808,40,169,'peri'),H('C',848,54,173,'butter'),H('B',902,51,184,'coral',crest=False),H('A',953,56,181,'sea'),H('D',1009,76,158,'lilac')]
PB=[(Q.front(8),380,173.2,1,0),(side(look=6),459,178.2,1,0),(Q.front(-9),496,183.7,1,0),(sleep(),527,183.7,1,0),(side(look=12),581.2,170.7,-1,0),(connor(-6),864.2,170.7,1,0),(side(look=8),912,183.7,1,0),(pigeon(),941,183.7,-1,0),(Q.front(7),981,178.2,1,0),(side(look=-6),1065,171.8,-1,0)]
# tablets (481 to 1200): smaller, so the birds' heads stay under the menu and search buttons wherever the screen's edge puts them
TH=[H('A',-34,62,176,'sea'),H('B',28,60,182,'peach'),H('D',88,74,161,'lilac'),H('B',162,62,184,'butter',crest=False),H('C',224,56,180,'sky'),H('B',280,58,185,'rose',crest=False),H('A',338,58,181,'peach',chim=(58,2)),H('B',396,54,185,'sea',crest=False),H('A',450,72,169,'lilac'),H('C',522,52,177,'cream',True),
 H('A',574,44,179,'sky'),H('B',618,40,184,'rose',crest=False),H('A',658,44,178,'butter'),H('C',702,46,180,'lilac'),H('B',748,42,185,'sea',crest=False),H('A',790,44,179,'peach'),H('B',834,32,183,'cream',crest=False),
 H('C',866,54,176,'peri',True),H('B',920,60,184,'coral',crest=False),H('A',980,66,175,'sea'),H('B',1046,58,185,'butter',crest=False),H('D',1104,72,166,'lilac',True),H('B',1176,60,185,'sky',crest=False),H('A',1236,60,180,'rose'),H('B',1296,58,184,'peach',crest=False),H('A',1354,66,174,'butter',chim=(58,2)),H('C',1420,60,178,'sea')]
TB=[(Q.front(8),180,183.7,1,0),(side(look=10),207,183.7,-1,0),(sleep(),297,184.7,1,0),(side(look=-6),323,184.7,-1,0),(pigeon(),367,178.5,1,0),(connor(-6),424,184.7,1,0),(land(),486,166,1,.5),(side(look=6),903.5,173.6,1,0),(Q.front(9),937,183.7,1,0),(sleep(),965,183.7,-1,0),(side(look=-8),1013,172.2,1,0),(pigeon(),1074,184.7,-1,0),(Q.front(-7),1194,184.7,1,0),(side(look=10),1221,184.7,-1,0),(sleep(),1312,183.7,1,0)]
CL=CLOUD((120,64,210,9,.5),(430,34,180,7,.45),(1010,52,230,9,.5),(1330,30,170,7,.45),(700,16,260,7,.3)); CW=CLOUD((120,64,210,9,.5),(430,34,180,7,.45),(1010,52,230,9,.5),(1330,30,170,7,.45),(700,16,260,7,.3),(-330,48,175,9,.5),(1750,58,180,9,.5)); CP=CLOUD((450,40,150,7,.5),(960,34,170,7,.5),(720,20,200,6,.3))
if __name__=='__main__':
    what=sys.argv[1:] or ['line','paint']
    for m in what:
        compose('roofs_'+m,m,0,1440,DESK,DB,CL,fade=(192,214) if m=='line' else (186,213))
        compose('w/roofs_'+m,m,-560,2560,LEFT+DESK+RIGHT,WB,CW,fade=(192,214) if m=='line' else (186,213))
        compose('t/roofs_'+m,m,0,1440,TH,TB,CL,fade=(201,223) if m=='line' else (198,222),S=.52)
        compose('m/roofs_'+m,m,377,686,PH,PB,CP,fade=(202,224) if m=='line' else (199,223),S=.5)
