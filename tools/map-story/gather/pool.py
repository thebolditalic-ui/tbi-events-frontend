"""pool.py build | pool.py find 'regex' [n] : every free photo already seen in saved search pages, searchable without asking any site again."""
import sys,os,re,json,glob,pickle
sys.path[:0]=['/home/claude/work/build','/home/claude/work/build/n20']; import photos
F='/home/claude/work/build/next40/pool.pkl'
def build():
    D={}; real=photos.get
    for f in glob.glob(photos.C+'*'):
        try: s=open(f,errors='replace').read()
        except Exception: continue
        rows=[]
        if '"totalItems"' in s or 'modelExport' in s[:200000]:
            photos.get=lambda *a,**k: s
            try: rows=photos.flickr('x')
            except Exception: rows=[]
        elif '"imageinfo"' in s:
            try: rows=photos._commons(json.loads(s).get('query',{}).get('pages',{}))
            except Exception: rows=[]
        elif 'foreign_landing_url' in s:
            try:
                for r in json.loads(s).get('results',[]):
                    rows.append({'src':'openverse','title':r.get('title') or '','w':r.get('width') or 0,'h':r.get('height') or 0,'lic':(r.get('license') or '').upper()+' '+(r.get('license_version') or ''),'ok':(r.get('license') in('by','by-sa','cc0','pdm')),'by':r.get('creator'),'date':'','desc':'','page':r.get('foreign_landing_url'),'full':r.get('url'),'thumb':r.get('thumbnail')})
            except Exception: rows=[]
        for r in rows:
            if r.get('page') and r['page'] not in D: D[r['page']]=r
    photos.get=real; pickle.dump(D,open(F,'wb')); print(len(D),'free photos on file; usable',sum(1 for r in D.values() if r['ok']))
def find(rx,n=40):
    D=pickle.load(open(F,'rb')); R=re.compile(rx,re.I); out=[r for r in D.values() if r['ok'] and (r['w'] or 0)>=800 and R.search((r['title'] or '')+' | '+(r.get('desc') or ''))]
    out.sort(key=lambda r:(not R.search(r['title'] or ''),-r['w'])); return out[:n]
if __name__=='__main__':
    if sys.argv[1]=='build': build()
    else:
        for i,r in enumerate(find(sys.argv[2],int(sys.argv[3]) if len(sys.argv)>3 else 40)): print(i,r['src'],r['w'],r['h'],r['lic'],'|',(r['title'] or '')[:80],'|',r['by'],'|',r['date'],'|',r['page'])
