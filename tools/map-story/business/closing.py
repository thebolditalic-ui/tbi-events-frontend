"""python3 closing.py story ... : looks through every place's own site and recent Instagram captions for signs that it closed, is closing or moved"""
import sys,re,os,json,glob; import grab
RX=re.compile(r"(clos(?:ed|ing)[^.]{0,30}(?:permanent|doors|for good|this month|chapter|after \d+ years|location)|permanently closed|last day (?:of|will|is|open)|final (?:day|service|week|month)|farewell|saying goodbye|say goodbye|end of an era|we(?:'ve| have|’ve)? moved|we(?:'re| are|’re) moving|relocat\w+|new location|new owner\w*|temporarily closed|under renovation|gofundme|for sale)",re.I)
import subprocess
for st in sys.argv[1:]:
    for x in grab.lst(st):
        k=x[0]; f=f'{grab.B}cand/{st}/{k}/text.txt'; t=re.sub(r'\s+',' ',open(f).read()) if os.path.exists(f) else ''; out=[]
        for m in RX.finditer(t):
            s=t[max(0,m.start()-60):m.end()+70]
            if not any(s[20:60] in o for o in out): out.append(s)
        ig=[]
        for h in (x[3].split() if len(x)>3 else []):
            p=grab.B+'cache/ig_'+h+'.html'
            if not os.path.exists(p): continue
            q=open(p,encoding='utf8',errors='replace').read().replace('\\\\n',' ').replace('\\\\','').replace('\\"','"')
            for c in re.findall(r'"edge_media_to_caption":\{"edges":\[\{"node":\{"text":"(.*?)"\}\}',q):
                for m in RX.finditer(c): ig.append('@'+h+' '+c[max(0,m.start()-70):m.end()+90])
        out=out[:2]+ig[:3]
        if out: print(f'{st}/{k}:',' || '.join(o.replace('\n',' ') for o in out)[:620])
