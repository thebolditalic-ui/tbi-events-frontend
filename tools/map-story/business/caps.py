"""python3 caps.py handle ... : what an Instagram account's recent posts say (from the saved public embed page)"""
import re,sys
def caps(h):
    t=open(f'cache/ig_{h}.html',encoding='utf8',errors='replace').read(); t=t.replace('\\\\\\"','”').replace('\\"','"').replace('\\\\/','/').replace('\\/','/')
    C=re.findall(r'"edge_media_to_caption":\{"edges":\[\{"node":\{"text":"(.*?)"\}\}\]',t) or re.findall(r'"text":"(.*?)"\}',t); out=[]
    for c in C:
        c=re.sub(r'\\+u([0-9a-fA-F]{4})',lambda m:chr(int(m.group(1),16)),c); c=c.encode('utf-16','surrogatepass').decode('utf-16','ignore'); c=re.sub(r'\\+n',' ',c)
        if c not in out: out.append(c)
    return out
if __name__=='__main__':
    for h in sys.argv[1:]:
        print('=====',h)
        try: [print('  -',c[:520]) for c in caps(h)[:9]]
        except FileNotFoundError: print('  nothing saved')
