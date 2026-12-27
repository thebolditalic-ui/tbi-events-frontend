"""python3 links.py url... : emails, Instagram links and contact pages that a page really shows (opens it in Chrome)"""
import sys,re
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
def go(U):
    out=[]
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for u in U:
            pg=b.new_page(viewport={'width':1280,'height':900})
            try:
                pg.goto(u,timeout=40000,wait_until='domcontentloaded'); pg.wait_for_timeout(3000)
                r=pg.evaluate('''()=>({t:document.body.innerText,h:[...document.querySelectorAll('a[href]')].map(a=>a.href)})''')
            except Exception as e: out.append(f'== {u} ERR {str(e)[:80]}'); pg.close(); continue
            em=sorted(set(re.findall(r'[\w.+-]+@[\w-]+\.[a-z.]{2,}',r['t'],re.I)+[h[7:].split('?')[0] for h in r['h'] if h.lower().startswith('mailto:')]),key=str.lower)
            ig=sorted(set(re.findall(r'instagram\.com/([\w.]+)',' '.join(r['h']))))
            co=sorted(set(h for h in r['h'] if re.search(r'contact',h,re.I)))[:3]
            out.append(f"== {pg.url[:70]} | {len(r['t'])} | {em} | ig {ig} | {co}"); pg.close()
        b.close()
    return out
if __name__=='__main__':
    U=sys.argv[1:]
    with ThreadPoolExecutor(2) as ex:
        for o in ex.map(go,[U[0::2],U[1::2]]): print('\n'.join(o))
