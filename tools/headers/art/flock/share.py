"""The picture that shows when the page is shared: 1200 x 630, the same satin, pearls, logo and birds, twice the size."""
import base64, flock
from flock import sheet
from playwright.sync_api import sync_playwright
O='/home/claude/work/flock/out/'; T='/home/claude/work/gl/content/themes/edger-7-round126-frock-flock/assets/tbi/fw/'
u=lambda f,t: f'data:{t};base64,'+base64.b64encode(open(f,'rb').read()).decode()
flock.FEET_=211.2; big=lambda k: 38+76*k
birds=[('side',-6,big(-8),1,0),('side',12,big(-7),-1,0),('front',8,big(-6),1,0),('sleep',0,big(-5),1,0),('front',-9,big(4),1,0),('connor',-6,big(5),1,0),('side',12,big(6),-1,0),('side',-10,big(7),-1,0)]
sheet(1200,380,birds,1.24,'flock-share')
h=f'''<body style="margin:0;width:1200px;height:630px;position:relative;overflow:hidden;background:#FFF6E6">
<div style="position:absolute;left:0;right:0;top:0;height:539px;background:#05211A url({u(T+'emerald-m.webp','image/webp')}) 50% 42%/1560px auto"></div>
<div style="position:absolute;left:0;top:{504-200}px;width:1200px;height:380px;background:url({u(O+'claws-share.svg','image/svg+xml')}) 0 0/1200px 380px no-repeat,url({u(O+'pearls.webp','image/webp')}) calc(50% + 19px) 200px/456px 56px repeat-x,url({u(O+'flock-share.svg','image/svg+xml')}) 0 0/1200px 380px no-repeat,linear-gradient(#FFF6E6,#FFF6E6) 0 224px/100% 160px no-repeat"></div>
<img src="{u(O+'logo-flock.webp','image/webp')}" style="position:absolute;left:210px;top:52px;width:780px;filter:drop-shadow(0 2px 20px rgba(0,0,0,.5))"></body>'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); g=b.new_page(viewport=dict(width=1200,height=630)); g.set_content(h); g.wait_for_timeout(600); g.screenshot(path=O+'share.png'); b.close()
from PIL import Image; Image.open(O+'share.png').convert('RGB').save(O+'tbi-frock-flock-share.jpg',quality=90,optimize=True,progressive=True)
