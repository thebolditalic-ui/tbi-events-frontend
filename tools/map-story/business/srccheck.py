"""python3 srccheck.py story ... : where each business photo really came from; flags stock pictures and sites that aren't the business's own"""
import sys,re,importlib,os; sys.path.insert(0,'stories')
STOCK=re.compile(r'photo-1\d{9,}|pexels|unsplash|istock|shutterstock|adobe-?stock|gettyimages|depositphoto|dreamstime|homepage_defaults|freepik|pixabay|stock[-_]|canva|placeholder|default|template|whitelabel|11062b_|nsplsh|spotapps.co/website_images/ab_websites/.*/shared',re.I)
ALL='-v' in sys.argv
for s in [a for a in sys.argv[1:] if a!='-v']:
    m=importlib.import_module(s); P=[(a['name'],a['photo']) for a in m.b.A]+[('(top)',m.b.st['hero'])]
    for n,p in P:
        o=p.get('orig') or p.get('src') or ''
        if not p.get('biz'): continue
        if 'instagram.com' in o: continue
        if STOCK.search(o): print('STOCK?',s,n,'|',o[:170])
        elif ALL: print('   ',s,n,'|',o[:150])
