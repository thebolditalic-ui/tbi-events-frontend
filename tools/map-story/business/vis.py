"""python3 vis.py 'regex' url... : what a page really shows (hidden notices left out)"""
import sys,re
from playwright.sync_api import sync_playwright
rx=re.compile(sys.argv[1],re.I)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox']); 
    for u in sys.argv[2:]:
        pg=b.new_page(viewport={'width':1280,'height':900})
        try: pg.goto(u,timeout=45000,wait_until='domcontentloaded'); pg.wait_for_timeout(3500); t=pg.evaluate('document.body.innerText')
        except Exception as e: print('==',u,'ERR',str(e)[:90]); pg.close(); continue
        print('==',pg.url,len(t)); 
        L=[l.strip() for l in t.split('\n') if l.strip()]
        for l in L:
            if rx.search(l): print('   ',l[:420])
        pg.close()
    b.close()
