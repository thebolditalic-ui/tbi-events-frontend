import math, random
INK='#1a1414'
def el(tag, body='', **a):
    s=' '.join(f'{k.replace("_","-")}="{v}"' for k,v in a.items() if v is not None)
    return f'<{tag} {s}>{body}</{tag}>' if body!='' else f'<{tag} {s}/>'
def rect(x,y,w,h,fill,sw=6,rx=0,**k): return el('rect',x=x,y=y,width=w,height=h,rx=rx,fill=fill,stroke=INK if sw else 'none',stroke_width=sw,stroke_linejoin='round',**k)
def path(d,fill='none',sw=6,stroke=INK,**k): return el('path',d=d,fill=fill,stroke=stroke if sw else 'none',stroke_width=sw,stroke_linejoin='round',stroke_linecap='round',**k)
def circ(x,y,r,fill,sw=6,**k): return el('circle',cx=x,cy=y,r=r,fill=fill,stroke=INK if sw else 'none',stroke_width=sw,**k)
def ell(x,y,rx,ry,fill,sw=6,**k): return el('ellipse',cx=x,cy=y,rx=rx,ry=ry,fill=fill,stroke=INK if sw else 'none',stroke_width=sw,**k)
def line(x1,y1,x2,y2,sw=5,stroke=INK,**k): return el('line',x1=x1,y1=y1,x2=x2,y2=y2,stroke=stroke,stroke_width=sw,stroke_linecap='round',**k)
def text(x,y,s,size,font,fill=INK,weight=400,anchor='middle',ls=0,**k): return el('text',s,x=x,y=y,font_size=size,font_family=font,fill=fill,font_weight=weight,text_anchor=anchor,letter_spacing=ls,**k)
def g(*c,**k): return el('g',''.join(c),**k)
DEFS='''<defs>
<filter id="wob" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="wob2" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="21" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="6" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .5 -.12"/></filter>
</defs>'''
def page(w,h,body,fonts):
    return f'''<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?{fonts}&display=block" rel="stylesheet"><style>body{{margin:0}}svg{{display:block}}</style></head><body><svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{DEFS}{body}</svg></body></html>'''
