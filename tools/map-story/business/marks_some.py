"""python3 marks.py : reads the edges of every business photo in the packs, looking for a photographer's name or a copyright line"""
import json,re,glob,subprocess,io,sys
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
J=[]
for f in [f'perm_{s}.json' for s in sys.argv[1:]]:
    st=f[5:-5]; s=open(f'/home/claude/work/stories/{st}.py').read()
    for x in json.load(open(f)):
        if not x['key']: continue
        for i in dict.fromkeys(re.findall(r"P\('"+re.escape(x['key'])+r"',(\d+)",s)): J.append((st,x['by'],x['st'],x['key'],int(i)))
J=list(dict.fromkeys(J))
def one(j):
    st,by,s,k,i=j
    try: im=Image.open(f'cand/{s}/{k}/{i}.jpg').convert('L')
    except Exception as e: return j,'ERR'
    w,h=im.size; out=[]
    for box in ((0,int(h*.86),w//2,h),(w//2,int(h*.86),w,h),(0,0,w//2,int(h*.1)),(w//2,0,w,int(h*.1))):
        c=im.crop(box); z=min(4,2400/c.width); c=c.resize((int(c.width*z),int(c.height*z)),Image.LANCZOS); b=io.BytesIO(); c.save(b,'PNG')
        for args in (['--psm','11'],):
            r=subprocess.run(['tesseract','-','-',*args],input=b.getvalue(),capture_output=True,timeout=60).stdout.decode('utf8','ignore'); out.append(' '.join(r.split()))
    return j,' | '.join(out)
P=re.compile(r'©|\(c\)|copyright|photo|\.com|studio|images|20[012]\d',re.I)
with ThreadPoolExecutor(2) as ex:
    for j,t in ex.map(one,J):
        if t=='ERR' or P.search(t): print(j[0],'|',j[1],'|',j[3],j[4],'|',t[:160],flush=True)
print('done',len(J))
