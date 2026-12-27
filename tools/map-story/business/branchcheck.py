"""python3 branchcheck.py story ... : photos whose file name or page names another city or branch, so a picture of the New York bar doesn't end up on the Los Angeles pin"""
import re,json,os,sys
HINT=re.compile(r'(?i)(nyc|newyork|new-york|manhattan(?!-?beach)|brooklyn|vegas|chicago|miami|denver|san-?diego|orange|irvine|costa-?mesa|seattle|texas|dallas|austin|nashville|phoenix|arizona|vancouver|riverside|anaheim|memphis|atlanta|houston|sacramento|detroit|tulsa|santa-?ana|long-?beach|venice|pasadena|glendale|burbank|studio-?city|encino|calabasas|weho|west-?hollywood|beverly|santa-?monica|highland|echo-?park|dtla|downtown|culver|palo-?alto|san-?jose|oakland|berkeley|marin|walnut|burlingame|san-?mateo|napa|tokyo|london|paris|portland|honolulu|location)')
S='/home/claude/work/stories/'
for st in sys.argv[1:]:
    s=open(S+st+'.py').read()
    for m in re.finditer(r"P\('([a-z0-9]+)',(\d+),(?:'((?:[^'\\]|\\.)*)'|\"([^\"]*)\")(.{0,160})",s):
        k,i=m.group(1),int(m.group(2)); lst=st; q=re.match(r".*?story=(?:'([a-z0-9]+)'|(S\d?))",m.group(5).split('\n')[0])
        if q: lst=q.group(1) or (re.search(q.group(2)+r"='([a-z0-9]+)'",s) or [None,st])[1]
        p=f'cand/{lst}/{k}/meta.json'
        if not os.path.exists(p): continue
        M=json.load(open(p))
        if i>=len(M) or M[i].get('lic') or 'instagram' in M[i]['src']: continue
        n=re.sub(r'\?.*','',M[i]['src']).split('/')[-1]; pg=M[i].get('page',''); pg=pg.split('/',3)[-1] if pg.count('/')>2 else ''
        if HINT.search(n) or HINT.search(pg): print(st,k,i,'|',n[-70:],'|',pg[:60],'|',(m.group(3) or m.group(4))[:90])
