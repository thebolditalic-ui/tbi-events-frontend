"""python3 alive.py story [days] : the date of each place's newest Instagram post among those we saved (the post's short code holds its date), oldest first; quiet accounts deserve a second look"""
import sys,json,os,glob,re,datetime as D
A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
def when(code):
    n=0
    for c in code[:11]: n=n*64+A.index(c)
    return D.datetime.utcfromtimestamp(((n>>23)+1314220021721)/1000)
if __name__=='__main__':
    story=sys.argv[1]; lim=int(sys.argv[2]) if len(sys.argv)>2 else 60; now=D.datetime(2026,12,27); R=[]
    for f in glob.glob(f'cand/{story}/*/meta.json'):
        m=json.load(open(f)); W=[when(x['code']) for x in m if x.get('code')]
        if W: R.append((max(W),os.path.basename(os.path.dirname(f)),(m[-1].get('ig') or '')))
    for w,k,h in sorted(R):
        d=(now-w).days
        if d>=lim: print(' ',k,'newest post',w.strftime('%Y-%m-%d'),f'({d} days ago)',h)
    print(story,len(R),'accounts,',sum((now-w).days>=lim for w,_,_ in R),f'quiet for {lim}+ days')
