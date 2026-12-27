import urllib.request,urllib.parse,json,sys
def g(u,**p):
    p.setdefault('f','json')
    r=urllib.request.Request(u+'?'+urllib.parse.urlencode(p),headers={'User-Agent':'Mozilla/5.0'})
    return json.load(urllib.request.urlopen(r,timeout=60))
S={'la':'https://services5.arcgis.com/7nsPwEMP38bSkCjy/arcgis/rest/services/Trees_Data_Bureau_of_Street_Services/FeatureServer',
'pas':'https://services2.arcgis.com/zNjnZafDYCAJAbN0/arcgis/rest/services/Street_ROW_Trees/FeatureServer',
'cty':'https://services.arcgis.com/RmCCgQtiZLDCtblq/arcgis/rest/services/Public_Works_Road_Maintenance_Division_Tree_Inventory_(Public_View)/FeatureServer',
'bh':'https://services5.arcgis.com/7CXE3aevo18HlHBC/arcgis/rest/services/Trees_of_Beverly_Hills/FeatureServer',
'lb':'https://services9.arcgis.com/VlFl1uKubuJXOPfj/arcgis/rest/services/Long_Beach_Jacarandas/FeatureServer'}
if __name__=='__main__':
    for k,u in S.items():
        try:
            d=g(urllib.parse.quote(u,safe=':/()'))
            print('==',k,[(l['id'],l['name']) for l in d['layers']])
            for l in d['layers'][:2]:
                f=g(urllib.parse.quote(u,safe=':/()')+f"/{l['id']}")
                print('   ',l['id'],f.get('geometryType'),f.get('maxRecordCount'),f.get('editingInfo',{}).get('dataLastEditDate'),[x['name'] for x in f['fields']])
                n=g(urllib.parse.quote(u,safe=':/()')+f"/{l['id']}/query",where='1=1',returnCountOnly='true'); print('    count',n)
                s=g(urllib.parse.quote(u,safe=':/()')+f"/{l['id']}/query",where='1=1',outFields='*',resultRecordCount=1,returnGeometry='true',outSR=4326); print('    ',json.dumps(s['features'][:1])[:900])
        except Exception as e: print(k,repr(e)[:300])
