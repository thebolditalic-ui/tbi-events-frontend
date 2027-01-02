import re,random,math
import parrots as P
from parrots import G,put,side,front,sleep,hang,pigeon
def land():
    # coming in with its wings up: olive undersides, green coverts, red along the leading edge (that is how the red-masked ones really look)
    def wing(s):
        o=''; n=9
        for i in range(n):
            a=math.radians(-100+i*11.5); L=[74,80,82,80,75,68,60,52,45][i]; bx,by=12+i*1.0,-50+i*1.6; tx,ty=bx+L*math.cos(a+math.radians(20)),by+L*math.sin(a+math.radians(20)); nx,ny=-math.sin(a+.35)*12.5,math.cos(a+.35)*12.5; mx,my=bx+(tx-bx)*.62,by+(ty-by)*.62
            c=['#8E9437','#AAAD45','#8E9437','#AAAD45','#8E9437','#AAAD45','#7C9A3B','#93A840','#6E9A3C'][i]; o+=f'<path d="M{s*bx:.1f} {by:.1f} Q{s*(mx+nx):.1f} {my+ny:.1f} {s*tx:.1f} {ty:.1f} Q{s*(mx-nx):.1f} {my-ny:.1f} {s*bx:.1f} {by:.1f}Z" fill="{c}"/>'
        for i in range(8):
            a=math.radians(-96+i*12.5); L=[46,48,48,46,43,40,36,32][i]; bx,by=11+i*1.0,-50+i*1.8; a+=.35; tx,ty=bx+L*math.cos(a),by+L*math.sin(a); nx,ny=-math.sin(a)*12,math.cos(a)*12; mx,my=bx+(tx-bx)*.66,by+(ty-by)*.66
            o+=f'<path d="M{s*bx:.1f} {by:.1f} Q{s*(mx+nx):.1f} {my+ny:.1f} {s*tx:.1f} {ty:.1f} Q{s*(mx-nx):.1f} {my-ny:.1f} {s*bx:.1f} {by:.1f}Z" fill="{[G["g2"],G["g1"]][i%2]}"/>'
        return o+f'<path d="M{s*9} -56 C{s*12} -74 {s*15} -88 {s*22} -98 C{s*26} -86 {s*24} -68 {s*19} -52 C{s*16} -46 {s*10} -48 {s*9} -56Z" fill="{G["r1"]}"/>'
    f=front(-7); f=re.sub(r'<path d="M-17 -60 C-28.*?fill="#2A8F46"/><path d="M17 -60.*?fill="#2A8F46"/><path d="M-25 -20.*?/>','',f,flags=re.S); f=re.sub(r'<path d="M-17 -60 C-22 -55.*?/>','',f,flags=re.S); return wing(-1)+wing(1)+f
CON=('blue_h','blue_h2'); G['blue_h']='#5B9BC6'; G['blue_h2']='#3F7CA8'
connor=lambda look=0: side('blue_h','blue_h2',look,shoulder=False,pants=False)
Y=182
wire=lambda x0,y0,x1,y1,w,c,sag=0: f'<path d="M{x0} {y0} Q{(x0+x1)/2} {(y0+y1)/2+2*sag} {x1} {y1}" fill="none" stroke="{c}" stroke-width="{w}"/>'
def page(w=1440,sky=('#63BFD6','#A9DCDD','#E3F1E6'),birds=None):
    back=''.join(wire(*a) for a in [(-20,40,560,-16,1.7,'#2C5A66',3),(-20,104,1460,4,2.1,'#2C5A66',4),(-20,10,508,186,1.5,'#3C6F7A',2),(930,188,1460,66,1.7,'#2C5A66',3),(300,-10,340,190,1.3,'#4B7F8A',0),(1010,-10,1460,128,1.9,'#2C5A66',3),(1120,-10,1086,190,1.3,'#4B7F8A',0)])
    ins=lambda x,y,r=0: f'<g transform="translate({x} {y}) rotate({r})"><rect x="-9" y="-2.6" width="18" height="5.2" rx="2.6" fill="#243F47"/><circle cx="0" cy="0" r="4.2" fill="#F2E3C4" stroke="#243F47" stroke-width="1.6"/></g>'
    hw=ins(316,84.5,-4)+ins(1111,31.5,-4)+ins(214,90,18)+ins(1230,62,17)
    cloud=f'''<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{sky[0]}"/><stop offset=".62" stop-color="{sky[1]}"/><stop offset="1" stop-color="{sky[2]}"/></linearGradient><filter id="f" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="16 7"/></filter></defs><rect width="{w}" height="{Y}" fill="url(#s)"/><g filter="url(#f)" fill="#F7FBF4" opacity=".85"><ellipse cx="150" cy="176" rx="330" ry="24"/><ellipse cx="620" cy="186" rx="420" ry="26"/><ellipse cx="1180" cy="174" rx="380" ry="28"/><ellipse cx="1390" cy="150" rx="160" ry="16" opacity=".7"/></g>'''
    b=birds or [(side(),58,Y,1),(sleep(),104,Y,1),(hang(),176,Y+2,1),(front(-9),246,Y,1),(side(look=12),296,Y,-1),(land(),392,Y,1),(side(look=-14),474,Y,1),(front(12),962,Y,1),(side(look=8),1010,Y,-1),(pigeon(),1092,Y,1),(connor(-6),1160,Y,-1),(sleep(),1216,Y,-1),(hang(),1352,Y+2,-1),(side(),1404,Y,-1)]
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="250" viewBox="0 0 {w} 250"><clipPath id="c"><rect width="{w}" height="{Y}"/></clipPath>{cloud}<g clip-path="url(#c)">{back}{hw}</g><path d="M-10 {Y} H{w+10}" stroke="#16262B" stroke-width="4.2"/><path d="M-10 {Y-1.2} H{w+10}" stroke="#5E7A80" stroke-width=".9"/>'+''.join(put(p,x,y,.62,f) for p,x,y,f in b)+'</svg>'
if __name__=='__main__':
    open('/home/claude/work/hol/out/parrots.svg','w').write(page())
    top=f'<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="250" viewBox="0 0 1440 250">{put(side(look=10),842,80,.56,-1)}</svg>'; open('/home/claude/work/hol/out/parrots_top.svg','w').write(top)
