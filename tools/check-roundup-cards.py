#!/usr/bin/env python3
"""Check the cards on weekly roundups ("What to do in ... this week").

  python3 tools/check-roundup-cards.py URL [URL ...] [phone]

Give it the public address of each roundup (or a scheduled one's preview address from Ghost).
For every page it loads the story in a headless browser, waits for the ads, and reports:
  - each photo: which pick's card it is in, and whether it sits under the details line
  - photos left outside a card, paragraphs of a pick left outside its card, cards drawn in two pieces
  - a details-line style on a paragraph that is not a details line
It reads only; it changes nothing. Needs: pip install playwright && playwright install chromium.
The card script is section 14 of assets/tbi/tbi-site.js in the Ghost theme (see MAINTENANCE.md).
"""
import asyncio, sys
from playwright.async_api import async_playwright

UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
PHONE = 'phone' in sys.argv
URLS = [a for a in sys.argv[1:] if a.startswith('http')]
JS = """(()=>{const mc=document.querySelector('.main-content'); if(!mc) return null;
 const seq=[]; [...mc.children].forEach(c=>{ if(c.tagName==='DIV'&&c.classList.contains('tbi-article-content')) seq.push(...c.children); else seq.push(c); });
 const inCard=e=>e.classList.contains('tbi-ru-top')||e.classList.contains('tbi-ru-mid')||e.classList.contains('tbi-ru-end');
 const topOf=e=>{ if(!inCard(e)) return null; let n=e; while(n&&!n.classList.contains('tbi-ru-top')) n=n.previousElementSibling; return n; };
 const real=seq.filter(e=>!/^(DIV|IFRAME|INS|ASIDE|SCRIPT|STYLE|NOSCRIPT)$/.test(e.tagName));
 const first=real.findIndex(inCard), rest=real.findIndex(e=>e.tagName==='H2'&&/rest of the calendar/i.test(e.textContent));
 const body=e=>{const i=real.indexOf(e); return i>first&&(rest<0||i<rest);};
 const figs=[...mc.querySelectorAll('figure')].filter(f=>f.querySelector('img')&&!/kg-(bookmark|embed|video|gallery)-card/.test(f.className)).map(f=>{const im=f.querySelector('img'), t=topOf(f), pv=f.previousElementSibling;
   return {file:(im.getAttribute('src')||'').split('/').pop().split('?')[0].slice(0,40), cap:((f.querySelector('figcaption')||{}).textContent||im.getAttribute('alt')||'').trim().slice(0,50),
           card:t?(t.tagName==='P'?'the Free this week card':t.textContent.trim().slice(0,40)):null, under: pv&&pv.classList.contains('tbi-ru-meta'), inBody: body(f)}; });
 let broken=0; [...mc.querySelectorAll('.tbi-ru-top')].forEach(t=>{ if(t.classList.contains('tbi-ru-end')) return; let n=t.nextElementSibling; while(n&&n.classList.contains('tbi-ru-mid')) n=n.nextElementSibling; if(!n||!n.classList.contains('tbi-ru-end')) broken++; });
 const loose=real.filter((e,i)=>body(e)&&!inCard(e)&&e.tagName!=='H2'&&e.tagName!=='FIGURE'&&!(/^(P|UL|OL)$/.test(e.tagName)&&real[i-1].tagName==='H2')).map(e=>e.tagName+': '+e.textContent.trim().slice(0,50));
 const metaBad=[...mc.querySelectorAll('p.tbi-ru-meta')].filter(p=>!/[\\u00b7\\u2022|]/.test(p.textContent)).length;
 return {title:(document.querySelector('h1')||{}).textContent, figs, cards:mc.querySelectorAll('.tbi-ru-top').length, broken, loose, metaBad, over:document.documentElement.scrollWidth>innerWidth+1}; })()"""

async def main():
    if not URLS:
        print(__doc__); return 2
    problems = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 390 if PHONE else 1280, "height": 900}, user_agent=UA, is_mobile=PHONE)
        for u in URLS:
            pg = await ctx.new_page(); errs = []
            pg.on('console', lambda m: errs.append(m.text[:120]) if 'tbi-site.js' in m.text else None)
            try:
                await pg.goto(u, wait_until="domcontentloaded", timeout=45000); await pg.wait_for_timeout(7500)
                r = await pg.evaluate(JS)
            except Exception as e:
                print('COULD NOT LOAD', u, str(e)[:80]); problems += 1; await pg.close(); continue
            await pg.close()
            if not r: print('NO STORY BODY', u); problems += 1; continue
            print('\n' + (r['title'] or u).strip()); print('  cards:', r['cards'])
            for f in r['figs']:
                if f['card']: where = 'in ' + f['card'] + ('' if f['under'] or f['card'].startswith('the Free') else '  (NOT right under the details line)')
                elif f['inBody']: where = 'OUTSIDE A CARD'; problems += 1
                else: where = 'outside the picks (foot of the story), left as is'
                print('  photo %-40s %s' % ((f['cap'] or f['file'])[:40], where))
            for label, n in (('cards drawn in two pieces', r['broken']), ('details style on a non-details paragraph', r['metaBad'])):
                if n: print('  PROBLEM:', label, n); problems += n
            for x in r['loose']: print('  PROBLEM: left outside its card ->', x); problems += 1
            if r['over']: print('  PROBLEM: page is wider than the screen'); problems += 1
            for x in errs[:3]: print('  PROBLEM: script error ->', x); problems += 1
        await b.close()
    print('\nproblems:', problems); return 1 if problems else 0

sys.exit(asyncio.run(main()))
