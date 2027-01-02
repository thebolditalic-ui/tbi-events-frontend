import sys,asyncio
from playwright.async_api import async_playwright
async def main(src,out,w,h,s):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); g=await b.new_page(viewport={'width':w,'height':h},device_scale_factor=s); t=open(src).read(); await g.set_content(f'<body style="margin:0;background:transparent">{t}</body>'); await g.screenshot(path=out,omit_background=True,clip={'x':0,'y':0,'width':w,'height':h}); await b.close()
asyncio.run(main(sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),float(sys.argv[5]) if len(sys.argv)>5 else 1))
