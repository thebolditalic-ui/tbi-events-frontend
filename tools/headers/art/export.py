# web files for every theme: -d (1440 wide), -w (2560, for big screens), -m (phones), -logo, and a small picture for the admin page
import sys,os,json; sys.path.insert(0,'/home/claude/work/hol'); os.chdir('/home/claude/work/hol')
import numpy as np
from PIL import Image
from comp import logo,hexc
from final import T,shadow,P
from web import LAT,LAP
from defs_path import LOOKS
OUT='/home/claude/work/looks/web/'; TT={t[0]:t for t in T}; TT['rooftops']=('rooftops','','roofs_line',100,None,None,False); TT['steiner']=('steiner','','roofs_paint',100,None,None,False); Q={'lion':(74,72,78),'denim':(74,70,76),'pride':(78,74,80),'clover':(76,72,78),'knit':(76,72,78),'mirror':(78,74,80)}
def pool(im,p,S,x0,phone=False):
    if not p: return im
    cx,cy,rx,ry,c,op=p
    if phone: cy,rx,ry=105,rx*.89,ry*.90
    r=np.array(im).astype(np.float32); yy,xx=np.mgrid[0:im.height,0:im.width]/S; xx=xx+x0; d=np.sqrt(((xx-cx)/rx)**2+((yy-cy)/ry)**2); q=np.clip(1-d,0,1); q=(q*q*(3-2*q))*op; r[...,:3]=r[...,:3]*(1-q[...,None])+hexc(c)*q[...,None]; return Image.fromarray(r.clip(0,255).astype(np.uint8),'RGBA')
def trim(im): a=np.array(im)[...,3]; rows=np.where(a.max(1)>6)[0]; return im.crop((0,0,im.width,min(im.height,rows[-1]+3)))
def fit(im,w): return im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
def save(im,n,q): im.save(OUT+n+'.webp',quality=q,method=6,alpha_quality=(70 if n.endswith('logo') else 85)); return os.path.getsize(OUT+n+'.webp')//1024
def one(k,city):
    _,n,f,bar,l,pl,sh=TT[k]; sf='_la' if city=='la' and k not in('clover','pride') else ''
    if city=='la': l=LAT[k]; pl=LAP[k]
    qd,qw,qm=Q.get(k,(80,76,80)); src=Image.open(f'out/{f}{sf}.png').convert('RGBA'); S=1.5; d=fit(src,2160)
    if sh: d=shadow(d,4,4.5,.30)
    sz=[save(trim(pool(d,pl,S,0)),f'{k}-{city}-d',qd)]
    wf=f'out/w/{f}{sf}.png'
    if os.path.exists(wf): w=Image.open(wf).convert('RGBA')
    else: a=np.array(src); m=round(560*src.width/1440); w=Image.fromarray(np.concatenate([a[:,:m][:,::-1],a,a[:,-m:][:,::-1]],1),'RGBA')
    w=fit(w,3840)
    if sh: w=shadow(w,4,4.5,.30)
    sz.append(save(trim(fit(pool(w,pl,1.5,-560),3200)),f'{k}-{city}-w',qw))
    mf=f'out/m/{f}{sf}.png'
    if os.path.exists(mf): m=Image.open(mf).convert('RGBA')
    else: q=src.width/1440; m=src.crop((round(377*q),0,round(1063*q),src.height))
    m=fit(m,1029)
    if sh: m=shadow(m,4,4.5,.30)
    pm=pl if k!='hanukkah' else P('#060c2c' if city=='sf' else '#0f0528',.34)
    sz.append(save(trim(fit(pool(m,pm,1.5,377,True),960)),f'{k}-{city}-m',qm))
    tf=f'out/t/{f}{sf}.png'   # tablets, for the themes that have a picture of their own there (flag 4)
    if os.path.exists(tf): print(k,'tablet',save(trim(fit(Image.open(tf).convert('RGBA'),2160)),f'{k}-{city}-t',qd),'KB')
    lg=None
    if l is not None: lg=fit(logo(city,*l),680); sz.append(save(lg,f'{k}-{city}-logo',74))
    else: lg=fit(Image.open(f'/home/claude/work/live/img/logo-{city}.png').convert('RGBA'),680)
    print(f'{k:10s}{city}  desktop {sz[0]:4d} KB  big {sz[1]:4d} KB  phone {sz[2]:4d} KB  logo {sz[3] if len(sz)>3 else 0:3d} KB')
if __name__=='__main__':
    ks=sys.argv[1:]
    for k,n,t,c in LOOKS:
        for city in c:
            if ks and k not in ks and f'{k}-{city}' not in ks: continue
            one(k,city)
    t=Image.open('out/parrots_top.png').convert('RGBA').crop((1640,40,1724,224))
    for k in ('parrots','parrots2','rooftops','steiner'): t.save(OUT+k+'-sf-top.webp',quality=88,method=6)
