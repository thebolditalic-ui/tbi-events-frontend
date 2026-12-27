"""python3 vist.py maxLines 'regex' url ... : the visible lines of given pages that match (context: the next line too)"""
import sys,re
from playwright.sync_api import sync_playwright
mx=int(sys.argv[1]); rx=re.compile(sys.argv[2],re.I)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox'])
    for u in sys.argv[3:]:
        pg=b.new_page(viewport={'width':1280,'height':1000}); pg.route(re.compile(r'\.(png|jpe?g|webp|gif|mp4|woff2?)(\?|$)',re.I),lambda r:r.abort())
        try: pg.goto(u,timeout=30000,wait_until='domcontentloaded'); pg.wait_for_timeout(3000)
        except Exception as e: print('==',u,'ERR',str(e)[:70]); pg.close(); continue
        for _ in range(8): pg.mouse.wheel(0,2500); pg.wait_for_timeout(200)
        L=[l.strip() for l in pg.evaluate('document.body?document.body.innerText:""').split('\n') if l.strip()]; print('==',pg.url,len(L)); n=0; seen=set()
        for i,l in enumerate(L):
            if rx.search(l) and l not in seen:
                seen.add(l); print('   ',l[:230]); n+=1
                if n>=mx: break
        sys.stdout.flush(); pg.close()
    b.close()
