"""python3 readpack.py story ... : the words of a packed story, compact, for proofreading"""
import json,re,sys,html
for s in sys.argv[1:]:
    d=json.load(open(f'up/{s}.json')); p=d['post']; L=d['lexical']; L=json.loads(L) if isinstance(L,str) else L
    print('#####',s,'|',p['title'],'|',p['custom_excerpt'],'|',p['meta_title'],'|',p['meta_description'])
    out=[]
    def walk(n):
        t=n.get('type')
        if 'text' in n: return n['text']
        if t=='link': return '['+''.join(walk(c) for c in n.get('children',[]))+']'
        if t=='html': 
            h=n['html']; m=re.search(r'spots\s*[=:]\s*(\[.*?\]);',h,re.S); return '' 
        if t=='image': return ''
        return ''.join(walk(c) for c in n.get('children',[]))
    for n in L['root']['children']:
        x=walk(n).strip()
        if not x: continue
        tag={'heading':'## ' if n.get('tag')=='h2' else '# ','extended-heading':'## ' if n.get('tag')=='h2' else '# '}.get(n.get('type'),'')
        print(tag+x)
