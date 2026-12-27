"""python3 norm.py story : turns what the browser saved into ordinary photos, drops small or plain ones, renumbers"""
import sys,os,json,io,glob; from PIL import Image,ImageOps; B=''
for story in sys.argv[1:]:
    for f in glob.glob(f'{B}cand/{story}/*/meta.json'):
        d=os.path.dirname(f)+'/'; m=json.load(open(f))
        if not any(x.get('raw') for x in m): continue
        keep=[]
        for i,x in enumerate(m):
            if not x.get('raw'): keep.append((x,Image.open(f'{d}{i}.jpg').copy())); continue
            try:
                im=ImageOps.exif_transpose(Image.open(f'{d}{i}.raw')); a=im.convert('RGBA'); os.remove(f'{d}{i}.raw')
                if a.getextrema()[3][0]<250: continue
                im=a.convert('RGB'); w,h=im.size
                if w<640 or h<420 or not .5<w/h<2.7: continue
                t=im.resize((48,48)).tobytes()
                if len(set((t[j]//24,t[j+1]//24,t[j+2]//24) for j in range(0,len(t),3)))<26: continue
                im.thumbnail((1800,1800)); keep.append(({'src':x['src'],'page':x['page'],'w':w,'h':h},im))
            except Exception as e: continue
        for g in glob.glob(d+'*.jpg')+glob.glob(d+'*.raw'): os.remove(g)
        for i,(x,im) in enumerate(keep): im.save(f'{d}{i}.jpg',quality=90)
        json.dump([x for x,_ in keep],open(f,'w'))
    print(story,' '.join(f"{os.path.basename(os.path.dirname(f))}:{len(json.load(open(f)))}" for f in sorted(glob.glob(f'{B}cand/{story}/*/meta.json')) if len(json.load(open(f)))<4))
