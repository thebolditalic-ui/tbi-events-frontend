"""python3 ocr.py story ... : reads any words inside the photos that are about to be used (stock-agency marks, someone else's name)"""
import sys,json,base64,io,subprocess,glob,re,os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageOps
UP='up/'
def one(a):
    s,o,im=a; out=''
    for mode in (0,1):
        g=ImageOps.autocontrast(im.convert('L')); g=ImageOps.invert(g) if mode else g; f=f'/tmp/ocr_{os.getpid()}_{abs(hash((o["name"],mode)))}.png'; g.save(f)
        r=subprocess.run(['tesseract',f,'-','--psm','11'],capture_output=True,text=True,env={**os.environ,'OMP_THREAD_LIMIT':'1'}); os.remove(f); out+=' '+' '.join(w for w in r.stdout.split() if len(re.sub(r'\W','',w))>2)
    return s,o['name'],out
L=[]
for s in sys.argv[1:]:
    D={}
    for f in glob.glob(f'{UP}{s}.p*.json'): D.update(json.load(open(f))['data'])
    for o in json.load(open(f'{UP}{s}.json'))['images']:
        d=o.get('data') or D.get(o['key'])
        if d: L.append((s,o,Image.open(io.BytesIO(base64.b64decode(d)))))
BAD=re.compile(r'alamy|shutter|stock|getty|dreams|yelp|photo ?by|©|copyright|depositphotos|123rf|adobe st|tripadvisor|eater|infatuation|sfgate|chronicle|@\w+|\.com|studio|photograph',re.I)
with ThreadPoolExecutor(2) as x:
    for s,n,t in x.map(one,L):
        if BAD.search(t): print('CHECK',s,n,'|',' '.join(w for w in t.split() if BAD.search(w))[:160],flush=True)
print('read',len(L))
