"""python3 getimgs.py story key page url url ... : adds pictures at known addresses to a place's list (an organization's own site)"""
import sys,os,json,io; import grab; from PIL import Image,ImageOps
import urllib.request
UA={'User-Agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36'}
story,key,page,*urls=sys.argv[1:]; d=f'{grab.B}cand/{story}/{key}/'; os.makedirs(d,exist_ok=True); f=d+'meta.json'; m=json.load(open(f)) if os.path.exists(f) else []
have={x['src'] for x in m}
for u in urls:
    if u in have: continue
    try: b=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read(); im=ImageOps.exif_transpose(Image.open(io.BytesIO(b))).convert('RGB')
    except Exception as e: print('  no',u[-60:],str(e)[:60]); continue
    im.thumbnail((1800,1800)); im.save(f'{d}{len(m)}.jpg',quality=90); m.append({'src':u,'page':page,'w':im.width,'h':im.height}); print('  ',key,len(m)-1,im.size,u.split('/')[-1][:60])
json.dump(m,open(f,'w'))
