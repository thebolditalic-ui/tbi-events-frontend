import numpy as np,sys,math
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter,zoom
S=2; W,H=1440,232; w,h=W*S,H*S; yy,xx=np.mgrid[0:h,0:w].astype(np.float32)/S
def hx(c): v=np.array([int(c[i:i+2],16)/255 for i in(1,3,5)],np.float32); return np.where(v>.04045,((v+.055)/1.055)**2.4,v/12.92)
def enc(l): l=np.clip(l,0,None); l=l/(1+l*.18); return (np.where(l>.0031308,1.055*np.clip(l,1e-9,None)**(1/2.4)-.055,l*12.92)*255).clip(0,255).astype(np.uint8)
def fbm(cx,cy,oct=5,seed=0,gain=.55):
    g=np.random.default_rng(seed); o=np.zeros((h,w),np.float32); a=1.
    for i in range(oct):
        nx,ny=int(W/cx*2**i)+4,int(H/cy*2**i)+4; z=zoom(g.normal(0,1,(ny,nx)),((h+16)/(ny-3),(w+16)/(nx-3)),order=3)[:h,:w]; o+=a*z; a*=gain
    return o/np.std(o)
def burst(cx,cy,R,col,n,seed,sag=.10,tip=None,rings=1,lw=1.0,cut=.16):
    # one shell: trails thrown out from the middle, drooping, brightest at the tips
    g=np.random.default_rng(seed); I=np.zeros((h,w),np.float32); T=np.zeros((h,w),np.float32); m=70; t=np.linspace(cut,1,m)
    ph=g.uniform(0,6.28,n); ct=g.uniform(-1,1,n); st=np.sqrt(1-ct**2); rr=R*g.uniform(.90,1.06,n)*(np.where(g.random(n)<.35,.62,1.) if rings>1 else 1)
    X=cx+np.cos(ph)[:,None]*st[:,None]*rr[:,None]*(1-(1-t)**1.9); Y=cy+np.sin(ph)[:,None]*st[:,None]*rr[:,None]*(1-(1-t)**1.9)+sag*R*t**2.2; B=(.10+.55*t**2.2)*g.uniform(.5,1.2,(n,1))*(.75+.5*g.random((n,m)))
    for (P,A,TT) in ((I,B,None),):
        xi=(X*S).ravel(); yi=(Y*S).ravel(); b=A.ravel(); x0=np.floor(xi).astype(int); y0=np.floor(yi).astype(int); fx=xi-x0; fy=yi-y0
        for dx,dy,ww in ((0,0,(1-fx)*(1-fy)),(1,0,fx*(1-fy)),(0,1,(1-fx)*fy),(1,1,fx*fy)):
            ok=(x0+dx>=0)&(x0+dx<w)&(y0+dy>=0)&(y0+dy<h); np.add.at(I,(y0[ok]+dy,x0[ok]+dx),(b*ww)[ok])
    xi=(X[:,-1]*S).astype(int); yi=(Y[:,-1]*S).astype(int); ok=(xi>=0)&(xi<w)&(yi>=0)&(yi<h); np.add.at(T,(yi[ok],xi[ok]),g.uniform(.6,1.5,ok.sum())); return I*lw,T
PHB=None; PHP=None
def sf():
    fog=fbm(330,95,6,3); fog2=fbm(120,46,5,4); dens=np.clip(.58+.20*fog+.14*fog2+.22*(yy/190),0.05,1.3); t=np.clip(yy/185,0,1)[...,None]; L=hx('#0A1740')*(1-t)+hx('#2C4378')*t; L=L*(.45+.95*dens[...,None])
    for cx,cy,R,c,n,sd,p in PHB or ((196,66,92,'#FF2E45',95,1,1.15),(404,104,62,'#FFB63A',70,2,.8),(60,140,70,'#4F86FF',70,5,.55),(1052,62,86,'#3F7BFF',95,3,1.15),(1262,84,80,'#FF3A52',90,4,1.05),(1404,40,66,'#FFC14D',70,6,.8),(700,6,120,'#7FA0FF',60,7,.16),(536,26,46,'#DCE6FF',50,8,.42),(916,118,50,'#FFB347',60,9,.46)):
        I,T=burst(cx,cy,R,c,n,sd); d=np.hypot(xx-cx,(yy-cy)*1.05); soft=gaussian_filter(I+T*1.2,8.5*S)*30+gaussian_filter(I+T*.9,2.3*S)*7.5*np.clip(1.30-dens,.05,1); halo=np.exp(-(d/(R*1.0))**2)*.42+np.exp(-(d/(R*2.5))**1.5)*.20; L=L+(soft*.62+halo*(.25+1.15*dens))[...,None]*hx(c)*p*.92
    veil=np.clip((yy-70)/120+.22*fog2+.10*fog,0,1)[...,None]*.46; L=L*(1-veil*.9)+hx('#4C6494')*veil*(.55+.55*dens[...,None]); return L
def palm(d,x,y,hgt,lean,sc,seed):
    g=np.random.default_rng(seed); k=S*3; P=[]
    for i in range(41): t=i/40; P.append(((x+lean*t**1.7)*k,(y-hgt*t)*k))
    for i in range(40): d.line([P[i],P[i+1]],fill=255,width=int((4.0-1.7*i/40)*sc*k*.80))
    tx,ty=P[-1]; d.ellipse((tx-3.2*sc*k,ty-2*sc*k,tx+3.2*sc*k,ty+4.5*sc*k),fill=255)
    for j,ad in enumerate((-172,-155,-137,-118,-98,-80,-60,-42,-25,-8,-186,6,-199,19)):
        a=math.radians(ad+g.normal(0,4)); L=35*sc*g.uniform(.88,1.1)*k*(1 if j<10 else .80); dr=(.42+.50*abs(math.cos(a)))*g.uniform(.85,1.15); pts=[]
        for i in range(29): t=i/28; pts.append((tx+math.cos(a)*L*t,ty+math.sin(a)*L*t*.92+dr*L*t**2.3))
        for i in range(1,29):
            x1,y1=pts[i]; x0,y0=pts[i-1]; an=math.atan2(y1-y0,x1-x0); t=i/28; fl=6.4*sc*k*math.sin(math.pi*min(1,t*.80+.16))**.7; d.line([pts[i-1],pts[i]],fill=255,width=max(1,int(1.25*sc*k*(1-t*.6))))
            for s in(-1,1): q=an+s*(.80-.3*t); d.line([(x1,y1),(x1+math.cos(q)*fl,y1+math.sin(q)*fl)],fill=255,width=max(1,int(.78*sc*k)))
def la():
    t=np.clip(yy/185,0,1)[...,None]; L=hx('#0A0A2E')*(1-t)**1.2+hx('#5A2A6E')*t**1.5+hx('#C9566B')*t**5*.55; smoke=np.clip(.35+.3*fbm(240,80,5,6),0,1)
    for cx,cy,R,c,c2,n,sd in PHB or ((232,62,84,'#FF3348','#FFD0C0',150,1),(420,96,58,'#FFC24A','#FFF0C0',120,2),(74,104,52,'#6FA0FF','#E8F0FF',110,5),(1046,60,80,'#5C92FF','#E6EEFF',150,3),(1226,92,62,'#FF4A5E','#FFE0C8',130,4),(1392,48,64,'#FFC24A','#FFF0C0',120,6),(566,26,36,'#FFFFFF','#FFFFFF',80,8),(892,24,38,'#FF7BC0','#FFE0F0',80,9)):
        I,T=burst(cx,cy,R,c,n,sd); d=np.hypot(xx-cx,yy-cy); line=gaussian_filter(I,.42*S); gl=gaussian_filter(I+T*3,4*S)*5; tip=gaussian_filter(T,.62*S)*9; L=L+(line*2.6+gl+np.exp(-(d/(R*.95))**2)*.13*(.4+smoke))[...,None]*hx(c)+tip[...,None]*hx(c2)
    m=Image.new('L',(w*3,h*3),0); d=ImageDraw.Draw(m)
    for a in PHP or ((126,200,132,12,1.12,1),(178,200,92,-6,.9,2),(336,200,112,-9,1.0,3),(486,200,78,7,.78,4),(958,200,86,-8,.82,5),(1128,200,124,10,1.06,6),(1172,200,84,-5,.84,7),(1352,200,134,-10,1.12,8)): palm(d,*a)
    m=np.array(m.resize((w,h),Image.LANCZOS)).astype(np.float32)[...,None]/255; L=L*(1-m)+hx('#0B0718')*m; return L
def put(L,out,bunt='out/bunting.png',y=176):
    a=enc(L); im=Image.fromarray(a).convert('RGBA'); al=Image.new('L',im.size,0); al.paste(255,(0,0,w,int((y+1)*S))); im.putalpha(al); b=Image.open(bunt).convert('RGBA').resize((w,h),Image.LANCZOS); ba=np.array(b)[...,3]/255.; sh=gaussian_filter(np.roll(ba,int(-2*S),0),3*S)*.55; s=np.zeros((h,w,4),np.uint8); s[...,3]=(np.clip(sh,0,1)*255*(yy<y+1)).astype(np.uint8); im.alpha_composite(Image.fromarray(s,'RGBA')); im.alpha_composite(b); im.save(out)
if 'phone' not in sys.argv: put(sf(),'out/fourth.png'); put(la(),'out/fourth_la.png')
else:
    PHB=((478,54,78,'#FF2E45',90,1,1.1),(964,58,76,'#3F7BFF',90,3,1.15),(600,16,46,'#FFB63A',64,2,.72),(848,14,44,'#DCE6FF',50,8,.50),(400,120,54,'#4F86FF',60,5,.5),(1046,110,52,'#FFC14D',60,6,.6),(720,-10,110,'#7FA0FF',60,7,.16))
    put(sf(),'out/m/f.png'); Image.open('out/m/f.png').crop((377*S,0,1063*S,h)).save('out/m/fourth.png')
    PHB=((486,48,66,'#FF3348','#FFD0C0',140,1),(956,50,68,'#5C92FF','#E6EEFF',140,3),(612,14,36,'#FFC24A','#FFF0C0',90,2),(842,12,34,'#FF7BC0','#FFE0F0',80,9),(396,70,50,'#6FA0FF','#E8F0FF',100,5),(1048,62,50,'#FFC24A','#FFF0C0',100,6))
    PHP=((452,200,104,-8,.92,1),(540,200,74,7,.74,2),(906,200,78,-7,.76,4),(992,200,108,8,.94,6),(388,200,90,6,.84,3),(1052,200,84,-6,.80,7))
    put(la(),'out/m/f.png'); Image.open('out/m/f.png').crop((377*S,0,1063*S,h)).save('out/m/fourth_la.png')
