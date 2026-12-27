"""python3 visd.py 'regex' maxPages key=url[,url] ... : renders a shop's own pages (menus drawn by script) and prints lines that match"""
import sys,re,urllib.parse
from playwright.sync_api import sync_playwright
rx=re.compile(sys.argv[1],re.I); MX=int(sys.argv[2])
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox'])
    for a in sys.argv[3:]:
        k,us=a.split('=',1); seen=[]; Q=us.split(','); out=[]; host=urllib.parse.urlparse(Q[0]).netloc.replace('www.','')
        ctx=b.new_context(viewport={'width':1280,'height':1000}); pg=ctx.new_page()
        pg.route(re.compile(r'\.(png|jpe?g|webp|gif|mp4|woff2?)(\?|$)',re.I),lambda r:r.abort())
        while Q and len(seen)<MX:
            u=Q.pop(0)
            if u in seen: continue
            seen.append(u)
            try: pg.goto(u,timeout=25000,wait_until='domcontentloaded'); pg.wait_for_timeout(3000); 
            except Exception as e: out.append(('ERR '+str(e)[:50],u)); continue
            for _ in range(5): pg.mouse.wheel(0,2500); pg.wait_for_timeout(250)
            t=pg.evaluate('document.body?document.body.innerText:""')
            for l in t.split('\n'):
                l=l.strip()
                if l and rx.search(l) and l not in [o[0] for o in out]: out.append((l[:240],pg.url[-60:]))
            try: L=pg.eval_on_selector_all('a[href]','e=>e.map(x=>x.href)')
            except Exception: L=[]
            for h in L:
                if re.search(r'menu|order|sandwich|deli|toasttab|square|clover|chownow|cake|bak|shop|product|bread',h,re.I) and not re.search(r'instagram|facebook|yelp|google|doordash|ubereats|grubhub|gift',h) and h not in seen and h not in Q: Q.append(h.split('#')[0])
        print('==',k,len(seen),'pages'); [print('     ',x,'|',y) for x,y in out[:7]]; sys.stdout.flush(); ctx.close()
    b.close()
