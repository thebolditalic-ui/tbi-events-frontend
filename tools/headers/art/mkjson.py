# the first looks.json, and the rows for the database, from defs.py and the dates for 2027 to 2031
import json,sys,datetime as dt,zoneinfo
sys.path.insert(0,'/home/claude/work/looks'); from defs import LOOKS
PT=zoneinfo.ZoneInfo('America/Los_Angeles'); D=dt.date; T=dt.timedelta
LNY={2027:D(2027,2,6),2028:D(2028,1,26),2029:D(2029,2,13),2030:D(2030,2,3),2031:D(2031,1,23)}
HAN={2027:D(2027,12,24),2028:D(2028,12,12),2029:D(2029,12,1),2030:D(2030,12,20),2031:D(2031,12,9)}   # the first evening
def tg(y): d=D(y,11,1); return d+T((3-d.weekday())%7+21)
def rows():
    out=[]
    for y in range(2027,2032):
        l,h,t=LNY[y],HAN[y],tg(y)
        out.append(('lion',l-T(1),l+T(15)))
        out.append(('valentine',D(y,2,14) if l in (D(y,2,13),D(y,2,14)) else D(y,2,13),D(y,2,14)))
        out+=[('clover',D(y,3,13),D(y,3,17)),('pride',D(y,6,1),D(y,6,30)),('fourth',D(y,7,1),D(y,7,4)),('pie',t-T(7),t+T(3))]
        he=h+T(8); x1=D(y,12,10)
        if h<=x1<=he: x1=he+T(1)      # Hanukkah comes first and runs past the 10th: Christmas waits for it
        out.append(('knit',x1,D(y,12,25)))
        if h<=D(y,12,25) and he>=D(y,12,24):   # the two overlap on Christmas itself: Christmas keeps the 24th and 25th
            if h<D(y,12,24): out.append(('hanukkah',h,D(y,12,23)))
            out.append(('hanukkah',D(y,12,26),min(he,D(y,12,30))))
        else: out.append(('hanukkah',h,he))
        out.append(('mirror',D(y,12,31),D(y+1,1,2)))
    return sorted(out,key=lambda r:r[1])
ts=lambda d:int(dt.datetime(d.year,d.month,d.day,tzinfo=PT).timestamp())
def looks():
    o={}
    for k,n,kind,c in LOOKS: o[k]={city:[f'2027/01/look-{"parrots2" if k=="parrots" else k}-{city}',v['main'],v['foot'],v['line'],v['btn'],v['ring'],v['bar'],v['ico'],v['cream'],{'parrots':2,'rooftops':6,'steiner':6}.get(k,1)] for city,v in c.items()}
    return o
if __name__=='__main__':
    R=rows(); run=[[ts(D(2027,1,1)),ts(D(2027,1,4)),'ny27',3]]+[[ts(a),ts(b+T(1)),k,3] for k,a,b in R]
    j={'v':int(dt.datetime.now().timestamp()),'base':'https://storage.ghost.io/c/3b/f8/3bf8c529-c75f-4ce0-92fe-8f0c4cd2f092/content/files/','def':{'sf':'parrots','la':''},'run':run,'look':looks()}
    s=json.dumps(j,separators=(',',':'),ensure_ascii=False); open('/home/claude/tbi-events-frontend/tools/headers/looks.json','w').write(s+'\n'); print(len(s),'characters,',len(run),'runs')
