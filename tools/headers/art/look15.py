# draw a board in a plain browser to check it before sending
import sys,asyncio,re,os,json
from playwright.async_api import async_playwright
ids=json.load(open('web/ids.json')) if os.path.exists('web/ids.json') else {}; REV={v:k for k,v in ids.items()}
F='/home/claude/work/art/fonts/node_modules/@fontsource/'
css=''.join(f"@font-face{{font-family:'{n}';font-weight:{w};font-style:{s};src:url(https://f.test/{d}/files/{d}-latin-{w}-{s}.woff2)}}" for n,d,ws in (('Playfair Display','playfair-display',(400,600,700,800)),('Quattrocento Sans','quattrocento-sans',(400,700))) for w in ws for s in ('normal','italic'))
WD=int(os.environ.get('WD','1440'))
async def main(items):
    HB=json.load(open('web/boards.json')) if os.path.exists('web/boards.json') else {}
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for f in items:
            s=open('root/project/'+f+'.dc.html').read(); hel=re.search(r'<helmet>(.*?)</helmet>',s,re.S).group(1); body=re.search(r'</helmet>(.*?)</x-dc>',s,re.S).group(1)
            h=f"<!doctype html><html><head><meta charset=utf-8>{hel}</head><body>{body}</body></html>"
            c=await b.new_context(viewport={'width':WD,'height':900}); g=await c.new_page(); miss=[]
            async def rt(r):
                u=r.request.url
                if u=='https://x.test/': return await r.fulfill(body=h,content_type='text/html')
                if '/_blob/' in u:
                    n=u.split('/')[-1]; n=n[6:] if n.startswith('LOCAL-') else REV[n]; q='web/'+n+'.webp'
                    if not os.path.exists(q): miss.append(n); return await r.abort()
                    return await r.fulfill(path=q,content_type='image/webp')
                if 'googleapis' in u: return await r.fulfill(body=css,content_type='text/css')
                if 'f.test' in u: return await r.fulfill(path=F+u.split('f.test/')[1],content_type='font/woff2',headers={'access-control-allow-origin':'*'})
                await r.abort()
            await g.route('**/*',rt); await g.goto('https://x.test/'); await g.wait_for_timeout(900)
            HH=await g.evaluate("Math.ceil(document.querySelector('.root').getBoundingClientRect().height)"); HB[f]=HH if WD==1440 else HB.get(f)
            ys=await g.evaluate("[...document.querySelectorAll('section')].map(e=>Math.round(e.getBoundingClientRect().top+scrollY))")
            bad=await g.evaluate("[...document.images].filter(i=>!i.naturalWidth).length"); nat=await g.evaluate("[...document.images].map(i=>[i.naturalWidth/i.naturalHeight,i.width/i.height]).filter(a=>Math.abs(a[0]/a[1]-1)>.012)")
            await g.screenshot(path=f'out/b_{f}'+('' if WD==1440 else f'_{WD}')+'.png',full_page=True); print(f,'height',HH,'broken images',bad,'missing',miss,'stretched',nat,'strips at',ys); await c.close()
        await b.close()
    json.dump(HB,open('web/boards.json','w'))
asyncio.run(main(sys.argv[1:] or ['Main','LosAngeles']))
