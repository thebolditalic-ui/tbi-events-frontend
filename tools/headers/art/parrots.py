# the wild parrots of Telegraph Hill on a Muni wire, drawn as shapes
import sys,subprocess,os
G=dict(g1='#3FAE4E',g2='#2A8F46',g3='#1C6E3B',lime='#9BD252',yel='#D6E25A',r1='#EA3A2D',r2='#C4222A',r3='#8F1626',beak='#F6E6C6',beak2='#D9BF94',ring='#FFFFFF',eye='#20150F',blue='#2B62B5',blue2='#1C4488',foot='#8B7B70',ink='#14301F')
def face(hx,hy,s=1,look=0,c1='r1',c2='r2',flip=1):
    # head seen from the side, beak to the right
    return f'''<g transform="translate({hx} {hy}) scale({s*flip} {s}) rotate({look})">
  <path d="M-15 9 C-19 -4 -12 -17 2 -17 C13 -17 18 -9 17 0 C16 9 8 14 -2 15 C-8 15.5 -13 14 -15 9Z" fill="{G[c1]}"/>
  <path d="M-15 9 C-18 -3 -13 -13 -5 -16 C-10 -8 -10 3 -5 14 C-9 14.5 -13 13 -15 9Z" fill="{G[c2]}" opacity=".75"/>
  <path d="M12 -8 C22 -10 27 -2 23.5 9 C22.5 12 20.6 13 20 10.5 C19.4 6 17 4.5 12.5 4 C10.5 0 10.5 -5 12 -8Z" fill="{G['beak']}"/><path d="M12.5 4.4 C17 5 18.6 7.6 17.6 10.6 C16 12.6 11.5 11 10.4 7Z" fill="{G['beak2']}"/><path d="M12 -8 C16 -9 19 -8 21 -6 C17.5 -6 14 -5 12 -2Z" fill="#fff" opacity=".6"/>
  <circle cx="5.4" cy="-4.6" r="5.1" fill="{G['ring']}"/><circle cx="6" cy="-4.6" r="2.9" fill="{G['eye']}"/><circle cx="7.1" cy="-5.8" r=".95" fill="#fff"/></g>'''
def rows(n,x0,y0,dx,dy,w,c,op=.5):   # little scalloped feather lines
    return ''.join(f'<path d="M{x0+i*dx-w} {y0+i*dy} q{w} {w*1.1} {2*w} 0" fill="none" stroke="{c}" stroke-width="1.5" stroke-linecap="round" opacity="{op}"/>' for i in range(n))
def side(c1='r1',c2='r2',look=0,wing='g2',pants=True,shoulder=True):
    # perched, side on, looking right; the wire runs under the feet at y=0
    return f'''<path d="M-15 -8 C-21 16 -24 34 -22 52 C-17 46 -10 24 -3 -4Z" fill="{G['g3']}"/><path d="M-11 -8 C-15 14 -18 34 -17.5 47 C-12 38 -7 18 -2 -4Z" fill="{G['g2']}"/>
  <path d="M-12 -70 C-26 -56 -27 -26 -18 -6 C-10 4 6 3 14 -7 C25 -22 23 -52 10 -68 C4 -74 -6 -76 -12 -70Z" fill="{G['g1']}"/><path d="M10 -66 C23 -50 24 -22 13 -7 C7 1 -1 2 -7 0 C8 -12 13 -38 10 -66Z" fill="{G['lime']}" opacity=".85"/>
  {rows(3,9,-46,1.5,8,3.6,G['g1'],.55)}{rows(3,13.5,-34,-.6,8,3.2,G['g1'],.5)}
  <path d="M-10 -58 C-26 -48 -29 -18 -20 8 C-18 14 -15 15 -13.5 9 C-4 -8 6 -34 0 -52 C-2 -58 -6 -60 -10 -58Z" fill="{G[wing]}"/><path d="M-22 -14 C-22 -2 -20 7 -17.5 13 C-16 13.8 -14.6 12.5 -13.5 9 C-9 0 -5 -8 -2.6 -17 C-9 -6 -16 -6 -22 -14Z" fill="{G['blue']}"/><path d="M-20.5 -4 C-19.5 4 -18.5 9 -17 13 C-15.6 13.5 -14.4 12 -13.5 9 C-11.6 5.4 -9.8 2 -8 -1.6 C-12 2 -17 1 -20.5 -4Z" fill="{G['blue2']}"/>
  {rows(3,-15,-38,5.6,-1,3.6,G['g3'],.75)}{rows(4,-19,-29,5.4,-1,3.6,G['g3'],.75)}{rows(4,-20,-20,5.2,-1,3.6,G['g3'],.7)}
  {f'<path d="M-11 -58 C-18 -53 -20 -46 -20 -42 C-13 -42 -5 -47 -3.5 -56 C-6 -59 -8.6 -59 -11 -58Z" fill="{G["r1"]}"/>' if shoulder else ''}
  {f'<path d="M-4 -8 C2 -14 11 -14 14 -8 C12 0 6 3 0 2 C-4 1 -5 -4 -4 -8Z" fill="{G["r1"] if pants else G["lime"]}"/>'}
  <path d="M-3 -1 q3.2 -4 6.4 0 q.6 5 -2 6 q-1.4 -2.6 -2.6 0 q-2.6 -1 -1.8 -6Z M6 -1 q3.2 -4 6.4 0 q.6 5 -2 6 q-1.4 -2.6 -2.6 0 q-2.6 -1 -1.8 -6Z" fill="{G['foot']}"/>{face(-1,-76,1.06,look,c1,c2)}'''
def front(tilt=0,c1='r1',c2='r2'):
    f=f'''<path d="M-6 -6 L-7 44 L0 53 L7 44 L6 -6Z" fill="{G['g3']}"/><path d="M-2.4 -6 L-2.6 46 L0 53 L2.6 46 L2.4 -6Z" fill="{G['g2']}"/>
  <path d="M0 -74 C-20 -74 -27 -46 -22 -20 C-19 -4 -9 4 0 4 C9 4 19 -4 22 -20 C27 -46 20 -74 0 -74Z" fill="{G['g1']}"/><path d="M0 -62 C-12 -60 -15 -38 -12 -20 C-10 -7 -5 0 0 0 C5 0 10 -7 12 -20 C15 -38 12 -60 0 -62Z" fill="{G['lime']}" opacity=".85"/>
  {rows(2,-4,-46,8,0,3.6,G['g1'],.6)}{rows(3,-8,-37,8,0,3.6,G['g1'],.6)}{rows(3,-8,-28,8,0,3.6,G['g1'],.6)}{rows(2,-4,-19,8,0,3.6,G['g1'],.6)}
  <path d="M-17 -60 C-28 -48 -29 -18 -19 6 C-16 2 -13 -8 -13 -22 C-13 -38 -12 -50 -17 -60Z" fill="{G['g2']}"/><path d="M17 -60 C28 -48 29 -18 19 6 C16 2 13 -8 13 -22 C13 -38 12 -50 17 -60Z" fill="{G['g2']}"/><path d="M-25 -20 C-24 -8 -21 1 -19 6 C-16 2 -14 -6 -13.4 -14 C-17 -10 -22 -12 -25 -20Z M25 -20 C24 -8 21 1 19 6 C16 2 14 -6 13.4 -14 C17 -10 22 -12 25 -20Z" fill="{G['blue']}"/>
  <path d="M-17 -60 C-22 -55 -25 -48 -25.4 -41 C-20 -42 -15 -47 -14 -53Z M17 -60 C22 -55 25 -48 25.4 -41 C20 -42 15 -47 14 -53Z" fill="{G['r1']}"/>
  <path d="M-12 -2 q3.4 -4.4 6.8 0 q.6 5.4 -2 6.4 q-1.4 -2.6 -2.8 0 q-2.8 -1 -2 -6.4Z M5.2 -2 q3.4 -4.4 6.8 0 q.6 5.4 -2 6.4 q-1.4 -2.6 -2.8 0 q-2.8 -1 -2 -6.4Z" fill="{G['foot']}"/>
  <g transform="translate(0 -78) rotate({tilt})"><path d="M0 -18 C-13 -18 -19 -8 -18 2 C-17 12 -9 17 0 17 C9 17 17 12 18 2 C19 -8 13 -18 0 -18Z" fill="{G[c1]}"/><path d="M-18 2 C-17 12 -9 17 0 17 C9 17 17 12 18 2 C14 9 8 12 0 12 C-8 12 -14 9 -18 2Z" fill="{G[c2]}" opacity=".8"/>
  <circle cx="-10.4" cy="-3.4" r="5.2" fill="#fff"/><circle cx="10.4" cy="-3.4" r="5.2" fill="#fff"/><circle cx="-10" cy="-3.2" r="2.9" fill="{G['eye']}"/><circle cx="10" cy="-3.2" r="2.9" fill="{G['eye']}"/><circle cx="-9" cy="-4.4" r=".9" fill="#fff"/><circle cx="11" cy="-4.4" r=".9" fill="#fff"/>
  <path d="M0 -7 C5.6 -7 7 -2 5.4 3 C4 7.6 1.6 11.6 0 12.4 C-1.6 11.6 -4 7.6 -5.4 3 C-7 -2 -5.6 -7 0 -7Z" fill="{G['beak']}"/><path d="M-5 4 C-3 8 3 8 5 4 C4 8 1.6 11.6 0 12.4 C-1.6 11.6 -4 8 -5 4Z" fill="{G['beak2']}"/></g>'''
    return f
def sleep():
    return f'''<path d="M-9 -6 C-13 16 -15 32 -14 47 C-9 38 -4 18 1 -2Z" fill="{G['g3']}"/>
  <path d="M0 -62 C-22 -62 -30 -38 -24 -16 C-20 -2 -10 4 1 4 C14 4 23 -4 26 -18 C30 -40 22 -62 0 -62Z" fill="{G['g1']}"/><path d="M6 -40 C20 -40 27 -28 25.5 -17 C23 -4 13 3.4 2 4 C10 -6 13 -22 6 -40Z" fill="{G['lime']}" opacity=".85"/>{rows(3,13,-26,3,7,3.4,G['g1'],.55)}
  <path d="M-12 -52 C-28 -42 -30 -14 -19 10 C-17 13 -15 12 -14 8 C-3 -8 6 -28 0 -46 C-3 -53 -7 -55 -12 -52Z" fill="{G['g2']}"/><path d="M-24 -14 C-23 -2 -20 7 -18 12 C-16 12.6 -15 11 -14 8 C-9 0 -6 -7 -3.4 -15 C-10 -6 -18 -6 -24 -14Z" fill="{G['blue']}"/>{rows(3,-16,-34,5.6,-1,3.6,G['g3'],.75)}{rows(4,-20,-25,5.4,-1,3.6,G['g3'],.7)}
  <path d="M-2 -66 C12 -70 24 -60 23 -46 C22 -36 12 -32 2 -35 C-9 -38 -15 -46 -13 -54 C-12 -60 -8 -64 -2 -66Z" fill="{G['r1']}"/><path d="M23 -46 C22 -36 12 -32 2 -35 C-9 -38 -15 -46 -13 -54 C-8 -44 10 -38 23 -46Z" fill="{G['r2']}" opacity=".8"/><path d="M4 -52 q5 4.6 10 0" stroke="#fff" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M4 -52 q5 4.6 10 0" stroke="{G['eye']}" stroke-width="1.5" fill="none" stroke-linecap="round"/>
  <path d="M-3 -1 q3.2 -4 6.4 0 q.6 5 -2 6 q-1.4 -2.6 -2.6 0 q-2.6 -1 -1.8 -6Z M7 -1 q3.2 -4 6.4 0 q.6 5 -2 6 q-1.4 -2.6 -2.6 0 q-2.6 -1 -1.8 -6Z" fill="{G['foot']}"/>'''
def hang():
    # upside down from the wire, looking at you the wrong way up
    return f'''<g transform="translate(0 0) scale(1 -1)">{side(look=26)}</g>'''
def land():
    # coming in with its wings up
    fe=lambda s:''.join(f'<path d="M{s*(8+i*1.5)} {-52-i*1.5} C{s*(20+i*7)} {-86-i*1} {s*(34+i*9)} {-112+i*9} {s*(44+i*8.4)} {-118+i*15} C{s*(45+i*7)} {-100+i*12} {s*(34+i*5)} {-70+i*6} {s*(14+i*1.5)} {-44+i*1}Z" fill="{[G["blue2"],G["blue"],G["blue"],G["g2"],G["g1"]][i]}"/>' for i in range(5))
    return f'''{fe(-1)}{fe(1)}<path d="M-9 -60 C-24 -72 -34 -84 -40 -98 C-36 -74 -24 -56 -10 -46Z M9 -60 C24 -72 34 -84 40 -98 C36 -74 24 -56 10 -46Z" fill="{G['r1']}"/>{front(-8)}'''
def pigeon():
    return f'''<path d="M-14 -8 C-20 8 -24 20 -25 30 C-18 30 -12 30 -9 28 C-5 16 -2 4 0 -4Z" fill="#5C6672"/><path d="M-22 22 L-24.6 30 C-18 30 -12 30 -9 28 L-7.4 22Z" fill="#39424D"/>
  <path d="M-4 -58 C-22 -52 -30 -28 -21 -8 C-14 4 10 4 18 -8 C28 -26 20 -50 6 -60Z" fill="#8E9AA8"/><path d="M8 -56 C22 -46 26 -24 17 -8 C11 1 3 3 -3 2 C12 -10 14 -34 8 -56Z" fill="#A9B4BF"/>
  <path d="M-12 -46 C-28 -36 -29 -12 -20 10 C-18 15 -15 15 -13.6 9 C-4 -6 5 -26 0 -40 C-3 -47 -8 -49 -12 -46Z" fill="#7B8794"/><path d="M-24 -14 C-18 -8 -10 -8 -4 -16 L-7 -9 C-12 -2 -19 -3 -23.4 -8Z M-22.6 -3 C-18 2 -13 2 -9 -4 L-12 3 C-15 7 -19 6 -21 3Z" fill="#39424D"/>
  <path d="M-5 -60 C-8 -50 -4 -42 4 -40 C13 -39 17 -46 14 -56 L10 -66 L-3 -66Z" fill="#3E7F6E"/><path d="M-5 -58 C-7 -50 -3 -43 4 -41 C9 -40 13 -42 14 -47 C8 -44 0 -48 -5 -58Z" fill="#8A5A9E"/>
  <path d="M-8 -66 C-10 -77 -3 -86 7 -85 C16 -84 19 -76 17 -69 C14 -61 4 -58 -3 -60 C-6 -61 -7.6 -63 -8 -66Z" fill="#6D7A88"/><path d="M16 -76 L27 -70.6 C26 -68.4 22 -67.4 17 -68.6Z" fill="#3B3430"/><ellipse cx="17.6" cy="-74.6" rx="3" ry="2" fill="#F3EEE6"/><circle cx="8.6" cy="-75" r="3.8" fill="#F08A2C"/><circle cx="8.9" cy="-75" r="1.9" fill="#1a120c"/><circle cx="9.6" cy="-75.8" r=".7" fill="#fff"/>
  <path d="M-3 -1 q3.2 -4 6.4 0 q.6 5 -2 6 q-1.4 -2.6 -2.6 0 q-2.6 -1 -1.8 -6Z M7 -1 q3.2 -4 6.4 0 q.6 5 -2 6 q-1.4 -2.6 -2.6 0 q-2.6 -1 -1.8 -6Z" fill="#C9605A"/>'''
def put(b,x,y,s=.64,flip=1,rot=0): return f'<g transform="translate({x} {y}) rotate({rot}) scale({s*flip} {s})">{b}</g>'
if __name__=='__main__':
    poses=[side(),front(8),sleep(),hang(),land(),pigeon(),side('g1','g2',shoulder=False,pants=False)]
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="420" viewBox="0 0 1400 420"><rect width="1400" height="420" fill="#BFE0E4"/><path d="M0 250 H1400" stroke="#222" stroke-width="5"/>'+''.join(put(p,110+i*196,250 if i!=3 else 250,1.55) for i,p in enumerate(poses))+'</svg>'
    open('/home/claude/work/hol/out/poses.svg','w').write(svg)
