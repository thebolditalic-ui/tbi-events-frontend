# a strip of lace, drawn thread by thread: net ground, hearts, roses, a scalloped edge with picots
import math,sys
def build(w=1440,rep=96.,col='#12040A',top=0.):
    o=[]; n=int(w/rep)+2; x0=-((n*rep-w)/2)
    yb=lambda u:39+20.5*math.sqrt(max(0,1-((u-.5)*2)**2))**1.0      # lower edge inside one repeat, u 0..1
    edge=[(x0+(i+u/24)*rep,yb(u/24)) for i in range(n) for u in range(24)]+[(x0+n*rep,yb(1))]
    area='M'+' '.join(f'{x:.2f},{y:.2f}' for x,y in edge)+f' L{x0+n*rep:.1f},5 L{x0:.1f},5 Z'
    s=4.7; h=s*.5; net=[]   # net of little hexagons
    for r in range(int(66/(s*.86))+2):
        y=3+r*s*.866*1.0; xs=x0+(r%2)*s/2
        net.append('M'+' '.join(f'{xs+k*s/2:.2f},{y+(0 if k%2 else s*.29):.2f}' for k in range(int((w+rep*2)/(s/2)))))
        net+= [f'M{xs+k*s:.2f},{y+s*.29:.2f}v{s*.577:.2f}' for k in range(int((w+rep*2)/s))]
    o.append(f'<clipPath id="a"><path d="{area}"/></clipPath><g clip-path="url(#a)"><path d="{" ".join(net)}" fill="none" stroke="{col}" stroke-width=".62" opacity=".92"/></g>')
    T=lambda d,sw=1.5,f='none',op=1: f'<path d="{d}" fill="{f}" stroke="{col}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round" opacity="{op}"/>'
    heart=lambda k,cx,cy: f'M{cx},{cy+12.5*k} C{cx-5*k},{cy+7.5*k} {cx-15*k},{cy+1*k} {cx-14*k},{cy-6.5*k} C{cx-13.2*k},{cy-13.5*k} {cx-3.6*k},{cy-14.5*k} {cx},{cy-6.8*k} C{cx+3.6*k},{cy-14.5*k} {cx+13.2*k},{cy-13.5*k} {cx+14*k},{cy-6.5*k} C{cx+15*k},{cy+1*k} {cx+5*k},{cy+7.5*k} {cx},{cy+12.5*k}Z'
    def rose(cx,cy,r,p=6):
        g=''
        for i in range(p):
            a=2*math.pi*i/p-math.pi/2; px,py=cx+math.cos(a)*r*.62,cy+math.sin(a)*r*.62; g+=f'<ellipse cx="{px:.2f}" cy="{py:.2f}" rx="{r*.44:.2f}" ry="{r*.36:.2f}" transform="rotate({math.degrees(a):.1f} {px:.2f} {py:.2f})" fill="{col}" fill-opacity=".86" stroke="{col}" stroke-width="1.1"/>'
        return g+f'<circle cx="{cx}" cy="{cy}" r="{r*.30:.2f}" fill="#fff" fill-opacity="0" stroke="{col}" stroke-width="1.5"/>'
    leaf=lambda x,y,a,L,wd: f'<path transform="translate({x:.2f} {y:.2f}) rotate({a:.1f})" d="M0 0 C{L*.3} {-wd} {L*.75} {-wd} {L} 0 C{L*.75} {wd} {L*.3} {wd} 0 0Z" fill="{col}" fill-opacity=".86" stroke="{col}" stroke-width=".9"/>'
    for i in range(n):
        X=x0+i*rep; c=X+rep/2
        # the heart: thick cord outline, close stitching, a flower cut out of the middle
        o.append(f'<mask id="m{i}"><rect x="{X}" y="0" width="{rep}" height="70" fill="#fff"/>{"".join(f"<circle cx=\'{c+math.cos(a)*3.5:.2f}\' cy=\'{29-1.4+math.sin(a)*3.5:.2f}\' r=\'1.75\' fill=\'#000\'/>" for a in [2*math.pi*k/5-math.pi/2 for k in range(5)])}</mask>')
        o.append(f'<path d="{heart(1.06,c,29)}" fill="{col}" fill-opacity=".80" mask="url(#m{i})"/>'); o.append(T(heart(1.28,c,29),1.9)); o.append(T(heart(1.06,c,29),1.0))
        for sg in (-1,1):   # stems and leaves out to the roses
            o.append(T(f'M{c+sg*15} {33} C{c+sg*22} {42} {c+sg*33} {40} {c+sg*38} {28}',1.5)); 
            for (t,a,L) in ((.18,70,8),(.42,20,8.5),(.66,-20,8),(.40,110,7.5)):
                bx=(1-t)**3*(c+sg*15)+3*(1-t)**2*t*(c+sg*22)+3*(1-t)*t*t*(c+sg*33)+t**3*(c+sg*38); by=(1-t)**3*33+3*(1-t)**2*t*42+3*(1-t)*t*t*40+t**3*28; o.append(leaf(bx,by,a if sg>0 else 180-a,L,2.2))
            o.append(T(f'M{c+sg*14} {21} C{c+sg*20} {12} {c+sg*28} {12} {c+sg*33} {17}',1.2)); o.append(leaf(c+sg*23,13.6,-62 if sg>0 else 242,6.5,1.9)); o.append(leaf(c+sg*28.5,13.9,60 if sg>0 else 120,6.5,1.9))
        o.append(rose(X,23,11.5)); 
        # scalloped border: two cords with beads between, picots outside
        P=[(X+u/40*rep,yb(u/40)) for u in range(41)]; d=lambda off:'M'+' '.join(f'{x:.2f},{y-off:.2f}' for x,y in P)
        o.append(T(d(.2),2.3)); o.append(T(d(5.6),1.25)); L=[0]
        for a,b in zip(P,P[1:]): L.append(L[-1]+math.dist(a,b))
        def at(s):
            for k in range(40):
                if L[k+1]>=s: f=(s-L[k])/(L[k+1]-L[k]+1e-9); return P[k][0]+(P[k+1][0]-P[k][0])*f,P[k][1]+(P[k+1][1]-P[k][1])*f,math.atan2(P[k+1][1]-P[k][1],P[k+1][0]-P[k][0])
            return *P[-1],0
        m=round(L[-1]/5.2)
        for k in range(m): x,y,a=at((k+.5)*L[-1]/m); o.append(f'<circle cx="{x-math.sin(a)*2.5:.2f}" cy="{y+math.cos(a)*2.5:.2f}" r="1.75" fill="none" stroke="{col}" stroke-width="1"/>')
        m=round(L[-1]/6.6)
        for k in range(m): x,y,a=at((k+.5)*L[-1]/m); o.append(f'<circle cx="{x:.2f}" cy="{y-2.9:.2f}" r="1.05" fill="{col}"/>')
    sc='M'+f'{x0} 5 '+' '.join(f'q3.2 -5.2 6.4 0' for _ in range(int((w+rep*2)/6.4))); o.append(T(sc,1.1)); o.append(T(f'M{x0} 6.2 H{w+rep}',1.7)); o.append(T(f'M{x0} 9.6 H{w+rep}',.9))
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="70" viewBox="0 -3 {w} 70">{"".join(o)}</svg>'
if __name__=='__main__': open(sys.argv[1],'w').write(build(col=sys.argv[2] if len(sys.argv)>2 else '#12040A'))
