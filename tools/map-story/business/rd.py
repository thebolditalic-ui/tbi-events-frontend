"""python3 rd.py 'regex or -' chars url ... : the words on a page, or just the words around matches; IMG=1 lists its pictures"""
import sys,re,os,urllib.request,html
UA={'User-Agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36'}
rx,n,*U=sys.argv[1:]; n=int(n)
for u in U:
    try: r=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=30); t=r.read().decode('utf8','ignore'); g=r.geturl()
    except Exception as e: print('==',u,'ERR',str(e)[:80]); continue
    x=re.sub(r'<(script|style|noscript|svg)[\s\S]*?</\1>',' ',t); x=html.unescape(re.sub(r'<[^>]+>',' ',x)); x=re.sub(r'\s+',' ',x); print('==',g,len(x))
    if rx=='-': print(x[:n])
    else:
        last=-n
        for m in re.finditer(rx,x,re.I):
            if m.start()-last<n: continue
            last=m.start(); print('  …',x[max(0,last-n//3):last+n])
    if os.environ.get('IMG'):
        im=[]; [im.append(i) for i in re.findall(r'https?:(?:\\?/){2}[^\s"\'\\)>]+?\.(?:jpe?g|png|webp)',t.replace('\\/','/')) if i not in im]; print('   IMG',len(im)); print('\n'.join('     '+i for i in im[:int(os.environ['IMG'])]))
