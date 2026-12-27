"""python3 igcaps.py story ... : for each Instagram photo that a story uses, the post it came from and any words that say somebody else took it"""
import re,sys,json,os,glob
def cap(h,code):
    f=f'cache/ig_{h}.html'
    if not os.path.exists(f): return ''
    t=open(f,encoding='utf8',errors='replace').read(); t=t.replace('\\\\\\"','”').replace('\\"','"').replace('\\\\/','/').replace('\\/','/')
    i=t.find('"shortcode":"'+code)
    if i<0: return ''
    j=t.find('"shortcode":"',i+20); seg=t[i:j if j>0 else i+6000]
    m=re.search(r'"edge_media_to_caption":\{"edges":\[\{"node":\{"text":"(.*?)"\}\}\]',seg)
    c=m.group(1) if m else ''
    c=re.sub(r'\\+u([0-9a-fA-F]{4})',lambda m:chr(int(m.group(1),16)),c); c=c.encode('utf-16','surrogatepass').decode('utf-16','ignore'); return re.sub(r'\\+n',' ',c)
out={}
for s in sys.argv[1:]:
    src=open(f'/home/claude/work/stories/{s}.py').read()
    for m in re.finditer(r"P\('([a-z0-9]+)',(\d+),(.*?)\)[,)]",src,re.S):
        k,i,rest=m.group(1),int(m.group(2)),m.group(3); st=re.search(r"story=(?:'([a-z0-9]+)'|(S\d))",rest); lst=s
        if st: lst=st.group(1) or re.search(st.group(2)+r"='([a-z0-9]+)'",src).group(1)
        f=f'cand/{lst}/{k}/meta.json'
        if not os.path.exists(f): continue
        x=json.load(open(f))[i]
        if not x.get('code'): continue
        c=cap(x['ig'],x['code']); by=re.search(r"by=(?:'([^']*)'|\"([^\"]*)\")",rest); who=(by.group(1) or by.group(2)) if by else k
        out[f'{lst}/{k}/{i}']={'who':who,'code':x['code'],'ig':x['ig'],'cap':c}
        hit=re.search(r'(?i)(📸|📷|🎥|photo(?:graphy|s)?(?: by| cred|:| courtesy)|repost|credit|pic by|shot by|thanks to @|thank you @|via @|from @|by @).{0,70}',c)
        if hit: print(s,'|',who,'|',x['code'],'|',c[max(0,hit.start()-40):hit.end()+20])
json.dump(out,open('igcaps_la.json','w'),ensure_ascii=False,indent=0); print(len(out),'Instagram photos,',sum(1 for v in out.values() if v['cap']),'with a caption saved')
