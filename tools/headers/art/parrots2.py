# the same flock for phones (480 page pixels wide at .7) and for big screens (2560)
import subprocess,random
import parrots_page as Q
from parrots_page import *
def scene(x0,w,birds,wires,ins_,clouds,sky=('#63BFD6','#A9DCDD','#E3F1E6')):
    ins=lambda x,y,r=0: f'<g transform="translate({x} {y}) rotate({r})"><rect x="-9" y="-2.6" width="18" height="5.2" rx="2.6" fill="#243F47"/><circle cx="0" cy="0" r="4.2" fill="#F2E3C4" stroke="#243F47" stroke-width="1.6"/></g>'
    back=''.join(wire(*a) for a in wires); hw=''.join(ins(*a) for a in ins_)
    cl=f'''<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{sky[0]}"/><stop offset=".62" stop-color="{sky[1]}"/><stop offset="1" stop-color="{sky[2]}"/></linearGradient><filter id="f" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="16 7"/></filter></defs><rect x="{x0}" width="{w}" height="{Y}" fill="url(#s)"/><g filter="url(#f)" fill="#F7FBF4" opacity=".85">'''+''.join(f'<ellipse cx="{a}" cy="{b}" rx="{c}" ry="{d}" opacity="{e}"/>' for a,b,c,d,e in clouds)+'</g>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="250" viewBox="{x0} 0 {w} 250"><clipPath id="c"><rect x="{x0}" width="{w}" height="{Y}"/></clipPath>{cl}<g clip-path="url(#c)">{back}{hw}</g><path d="M{x0-10} {Y} H{x0+w+10}" stroke="#16262B" stroke-width="4.2"/><path d="M{x0-10} {Y-1.2} H{x0+w+10}" stroke="#5E7A80" stroke-width=".9"/>'+''.join(put(p,x,y,s,f) for p,x,y,f,s in birds)+'</svg>'
B='#2C5A66'; G1='#3C6F7A'; G2='#4B7F8A'; S=.62
# --- big screens: the middle is the picture Saul picked, with more of the flock further out
mid=[(side(),58,Y,1),(sleep(),104,Y,1),(hang(),176,Y+2,1),(front(-9),246,Y,1),(side(look=12),296,Y,-1),(land(),392,Y,1),(side(look=-14),474,Y,1),(front(12),962,Y,1),(side(look=8),1010,Y,-1),(pigeon(),1092,Y,1),(connor(-6),1160,Y,-1),(sleep(),1216,Y,-1),(hang(),1352,Y+2,-1),(side(),1404,Y,-1)]
out=[(front(10),-22,Y,1),(side(look=-8),-108,Y,1),(side(look=10),-152,Y,-1),(hang(),-238,Y+2,-1),(sleep(),-306,Y,1),(land(),-398,Y,-1),(front(-6),-486,Y,1),(side(),-528,Y,1),(front(-8),1462,Y,1),(land(),1556,Y,1),(side(look=6),1628,Y,-1),(sleep(),1676,Y,-1),(hang(),1752,Y+2,1),(side(look=-10),1826,Y,1),(front(7),1872,Y,1),(side(),1960,Y,-1)]
ww=[(-580,58,560,-16,1.7,B,3),(-580,144,2020,-36,2.1,B,4),(-580,-60,-60,-6,1.5,G1,2),(-20,10,508,186,1.5,G1,2),(930,188,2020,-72,1.7,B,3),(300,-10,340,190,1.3,G2,0),(1010,-10,2020,300,1.9,B,3),(1120,-10,1086,190,1.3,G2,0),(-300,-10,-262,190,1.3,G2,0),(1700,-10,1668,190,1.3,G2,0),(-580,170,-20,10,1.5,G1,2)]
open('out/w/parrots.svg','w').write(scene(-560,2560,[(a,b,c,d,S) for a,b,c,d in [q for q in mid if q[1]!=1352]+out],ww,[(316,86.5,-4),(1111,31.5,-4),(214,90,18)],[(150,176,330,24,1),(620,186,420,26,1),(1180,174,380,28,1),(1390,150,160,16,.7),(-330,178,360,26,1),(1760,178,380,26,1),(-120,148,150,14,.6)]))
# --- phones: three on each side, under the two buttons, and one more at each edge for wider phones
ph=[(Q.front(8),414,Y,1),(side(look=6),459,Y,1),(Q.front(-9),496,Y,1),(sleep(),529,Y,1),(side(look=12),580,Y,-1),(side(look=-6),862,Y,1),(pigeon(),906,Y,1),(connor(-6),943,Y,-1),(Q.front(7),981,Y,1),(side(look=-6),1026,Y,-1)]   # eight on a 390 px phone since Saul asked for a couple more (Jan. 1, 8:27 p.m.)
pw=[(370,62,1070,16,2.1,B,3),(370,24,600,-12,1.7,B,2),(820,-12,1070,86,1.9,B,2),(556,-10,566,190,1.2,G2,0)]
open('out/m/parrots.svg','w').write(scene(377,686,[(a,b,c,d,.53) for a,b,c,d in ph],pw,[(557,51.5,-4)],[(470,178,190,24,1),(760,186,240,24,1),(990,174,180,26,1)]))
for a,w in (('w/parrots',2560),('m/parrots',686)): subprocess.run(['python3','svg2png.py',f'out/{a}.svg',f'out/{a}.png',str(w),'250','2'],check=True)
