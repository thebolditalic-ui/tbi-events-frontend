import json,urllib.parse,sys,time
from lay import g,S
def allq(u,where,fields,page):
    out=[];off=0
    while True:
        for t in range(4):
            try: d=g(u,where=where,outFields=fields,returnGeometry='true',outSR=4326,resultOffset=off,resultRecordCount=page,orderByFields='OBJECTID'); break
            except Exception as e: time.sleep(5)
        f=d.get('features',[]); out+=f; off+=len(f)
        if not f or not d.get('exceededTransferLimit'): break
    return out
q=lambda k,l=0:urllib.parse.quote(S[k],safe=':/()')+f'/{l}/query'
R={}
R['la']=allq(q('la'),"TOOLTIP LIKE '%acaranda%' OR TOOLTIP LIKE '%ACARANDA%'",'TreeID,TOOLTIP',1000); print('la',len(R['la']))
R['pas']=allq(q('pas'),"Common_Name LIKE '%JACARANDA%' OR Genus LIKE '%JACARANDA%'",'*',1000); print('pas',len(R['pas']))
R['cty']=allq(q('cty'),"SCIENTIFIC_NAME LIKE '%acaranda%'",'ADDRESS,SIDE,EXACT_DBH,EXACT_HEIG,Status,COMMUNITY,PROPSTREET,COMMON_editable',2000); print('cty',len(R['cty']))
R['bh']=allq(q('bh'),"BotanicalName LIKE '%acaranda%'",'*',2000); print('bh',len(R['bh']))
json.dump(R,open('jac.json','w'))
