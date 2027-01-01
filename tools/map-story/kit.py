"""Writes a map story as Ghost's own format, so it can be saved as a draft with every photo and credit in place.

How a new map is made (first used for the parking ticket and waterfall maps, 2026-12-26):
1. Gather the places and check every fact. Never use photos from Google or Yelp. Photos from a business's own site or Instagram are fine
   in a draft since 2026-12-26, because Saul asks permission before anything goes live: that way of working is in business/README.md.
2. Find a photo for each place with photos.py: only TBI's own, CC BY, CC BY-SA, CC0, public domain or "no known restrictions".
   Look at every one before using it. Skip photos that are mainly of one private person.
3. Write the story as Python data (see story below) and run lint(): it lists banned phrases, places with no photo, and pins
   whose names don't match a write-up.
4. pack(story, "name.json") and take that file and story.js to a signed-in Ghost tab. story.js stores the photos on the site and
   saves the draft under The Bold Italic's byline. It never publishes.
5. node check.js draft <the draft's preview id> looks at it on the real site at phone and computer size. Then
   node cards.js <preview id> <folder> photographs every card, and cards.py lays them out on one sheet to look over.

story = {title, slug, excerpt, meta, tags, hero, intro:[html], map:{title, cats, spots, note}, sections:[{h2, items:[{name, line, cost,
photo, text:[html], found}]}], outro:[{h2, text:[html]}], imgprefix (for file names), plain:[names of pins that have no write-up]}
photo = {src, w, h, alt, cap, by, page, lic}. The caption becomes "cap Photo: by/lic", with links to the photo and its license.
cost is optional: "$150 a year ($80 if you're a student)" becomes a bold line under the address, and the theme lists every cost under the map.
Name competing publications in the text without linking to them. The one exception is where a price came from: link that, and the kit adds
nofollow (Saul, Jan. 1, 2027). lint() lists any that are linked, so you can check that each one is a price.
found is optional: ["Where we found club fees:", ["Dolphin Club membership page", "https://..."], ...] is a small list of links at the end of
the card. Use it only when the write-up doesn't already say or link where the price came from.
One headline only: a map has no separate title for Google (Saul, Jan. 1, 2027: the headline in Ghost and the one on Google are 1:1). The
"metatitle" in the older example files is ignored.
What goes in cats, spots, areas (shaded zip codes or neighborhoods, from shapes.py), lines (routes, from trails.py), backdrop (one shaded area behind the pins), far
(places the map opens without) and directions is explained at the top of assets/tbi/tbi-map.js in the theme.
A finished story to copy from: examples/dumped.py. One with Wikimedia photos, a backdrop and far places: examples/s1906.py. One with routes: examples/hikes.py."""
import json,html,re
from html.parser import HTMLParser
def T(t,f=0): return {'detail':0,'format':f,'mode':'normal','style':'','text':t,'type':'extended-text','version':1}
# news sites and magazines: a link to one gets nofollow
PUBS=r'sfchronicle|sfgate|sfstandard|sfist\.|hoodline|eater\.com|timeout\.|theinfatuation|latimes|lataco|laist|lamag|laweekly|secretsanfrancisco|secretlosangeles|7x7|funcheap|brokeass|missionlocal|kqed|sfexaminer|thrillist|nobhillgazette|nytimes|mercurynews|eastbaytimes|berkeleyside|bizjournals|therealdeal|costar\.com|bisnow|bonappetit|foodandwine|wallpaper\.com|salon\.com|cntraveler|vogue\.com|sfweekly|curbed|ktla|ktvu|kron4|abc7|nbcbayarea|nbclosangeles|cbsnews|axios\.com|robbreport|forbes\.com'
rival=lambda u: bool(re.search(PUBS,re.sub(r'^https?://(www\.)?([^/]+).*$',r'\2',u),re.I))
class Inl(HTMLParser):
    def __init__(s): super().__init__(convert_charrefs=True); s.root=[]; s.stack=[s.root]; s.f=0
    def handle_starttag(s,t,a):
        if t in('b','strong'): s.f|=1
        elif t in('i','em'): s.f|=2
        elif t=='a':
            n={'children':[],'direction':'ltr','format':'','indent':0,'type':'link','version':1,'rel':'nofollow' if rival(dict(a)['href']) else dict(a).get('rel'),'target':None,'title':None,'url':dict(a)['href']}; s.stack[-1].append(n); s.stack.append(n['children'])
    def handle_endtag(s,t):
        if t in('b','strong'): s.f&=~1
        elif t in('i','em'): s.f&=~2
        elif t=='a': s.stack.pop()
    def handle_data(s,d): s.stack[-1].append(T(d,s.f))
def inl(h): p=Inl(); p.feed(h); return p.root
P=lambda h:{'children':inl(h),'direction':'ltr','format':'','indent':0,'type':'paragraph','version':1}
H=lambda h,t:{'children':inl(h),'direction':'ltr','format':'','indent':0,'type':'extended-heading','version':1,'tag':t}
UL=lambda a:{'children':[{'children':inl(f'<a href="{html.escape(u)}">{html.escape(t,quote=False)}</a>'),'direction':'ltr','format':'','indent':0,'type':'listitem','version':1,'value':i+1} for i,(t,u) in enumerate(a)],'direction':'ltr','format':'','indent':0,'type':'list','version':1,'listType':'bullet','start':1,'tag':'ul'}
HR={'type':'horizontalrule','version':1}
VIS={'web':{'nonMember':True,'memberSegment':'status:free,status:-free'},'email':{'memberSegment':'status:free,status:-free'}}
CARD=lambda h:{'type':'html','version':1,'html':h,'visibility':VIS}
sp=lambda t:'<span style="white-space: pre-wrap;">'+html.escape(t,quote=False)+'</span>'
LICURL={'CC BY 2.0':'https://creativecommons.org/licenses/by/2.0/','CC BY-SA 2.0':'https://creativecommons.org/licenses/by-sa/2.0/','CC BY 3.0':'https://creativecommons.org/licenses/by/3.0/','CC BY-SA 3.0':'https://creativecommons.org/licenses/by-sa/3.0/','CC BY-SA 2.5':'https://creativecommons.org/licenses/by-sa/2.5/','CC BY 2.5':'https://creativecommons.org/licenses/by/2.5/','CC BY 4.0':'https://creativecommons.org/licenses/by/4.0/','CC BY-SA 4.0':'https://creativecommons.org/licenses/by-sa/4.0/','CC0':'https://creativecommons.org/publicdomain/zero/1.0/'}
def caption(p):
    c=(p.get('cap') or '').strip(); c+='.' if c and not re.search(r'[.?!…]["”’\')]*$',c) else ''; lead=(c+' ' if c else '')+(p.get('kind') or 'Photo')+': '; L=p.get('lic') or ''
    who=f'<a href="{html.escape(p["page"])}">{sp(p["by"])}</a>' if p.get('page') else sp(p['by'])
    return sp(lead)+who+(sp('/')+(f'<a href="{LICURL[L]}">{sp(L)}</a>' if L in LICURL else sp(L)) if L else '')
def IMG(p): return {'type':'image','version':1,'src':p.get('ghost') or p['src'],'width':p['w'],'height':p['h'],'title':'','alt':p['alt'],'caption':caption(p),'cardWidth':'regular','href':''}
def mapcard(m): return '<div data-tbi-map><script type="application/json">\n'+json.dumps({k:m[k] for k in('title','cats','spots','areas','lines','backdrop','far','directions','note') if m.get(k) or m.get(k) is False},ensure_ascii=False,separators=(',',':')).replace('</','<\\/').replace('],["','],\n["')+'\n</script></div>'
SIG=['<em>The Bold Italic is a not-for-profit media organization, and we publish first-person perspectives about San Francisco and the Bay Area. We operate under a fiscal sponsorship of a 501(c)(3).</em>','<em>You can </em><a href="https://www.thebolditalic.com/#/portal/signup"><em>become a paid subscriber</em></a><em>. Or </em><a href="https://tbi.fyi/donate"><em>donate</em></a><em>. Or </em><a href="https://www.thebolditalic.com/about/"><em>learn more about us</em></a><em>.</em>']
def nodes(s):
    N=[P(x) for x in s['intro']]+[CARD(mapcard(s['map']))]
    for sec in s['sections']:
        N.append(H(html.escape(sec['h2'],quote=False),'h2')); N+=[P(x) for x in sec.get('intro',[])]
        for it in sec['items']:
            N.append(H(html.escape(it['name'],quote=False),'h3')); N.append(P('<em>'+it['line']+'</em>'))
            if it.get('cost'): N.append(P('<strong>What it costs to get in: '+it['cost']+'</strong>'))
            if it.get('photo'): N.append(IMG(it['photo']))
            N+=[P(x) for x in it['text']]
            if it.get('found'): N+=[P(html.escape(it['found'][0],quote=False)),UL(it['found'][1:])]
    for o in s.get('outro',[]):
        if o.get('h2'): N.append(H(html.escape(o['h2'],quote=False),'h2'))
        N+=[P(x) for x in o['text']]
    return N+[HR]+[P(x) for x in SIG]
def lexical(s): return {'root':{'children':nodes(s),'direction':'ltr','format':'','indent':0,'type':'root','version':1}}
def slugify(t): return re.sub(r'-+','-',re.sub(r'[^a-z0-9]+','-',t.lower().replace("'",'').replace('’',''))).strip('-')
def _t(n):
    if n['type']=='link': return f'<a href="{html.escape(n["url"])}"'+(f' rel="{n["rel"]}"' if n.get('rel') else '')+'>'+''.join(_t(c) for c in n['children'])+'</a>'
    x=html.escape(n['text'],quote=False); f=n['format']; x=f'<em>{x}</em>' if f&2 else x; return f'<strong>{x}</strong>' if f&1 else x
def page(s):
    o=[]
    for n in nodes(s):
        t=n['type']
        if t=='paragraph': o.append('<p>'+''.join(_t(c) for c in n['children'])+'</p>')
        elif t=='extended-heading': x=''.join(_t(c) for c in n['children']); o.append(f'<{n["tag"]} id="{slugify(re.sub("<[^>]+>","",x))}">{x}</{n["tag"]}>')
        elif t=='list': o.append('<ul>'+''.join('<li>'+''.join(_t(c) for c in li['children'])+'</li>' for li in n['children'])+'</ul>')
        elif t=='horizontalrule': o.append('<hr>')
        elif t=='html': o.append('\n<!--kg-card-begin: html-->\n'+n['html']+'\n<!--kg-card-end: html-->\n')
        elif t=='image': o.append(f'<figure class="kg-card kg-image-card kg-card-hascaption"><img src="{n["src"]}" class="kg-image" alt="{html.escape(n["alt"])}" loading="lazy" width="{n["width"]}" height="{n["height"]}"><figcaption>{n["caption"]}</figcaption></figure>')
    return ''.join(o)
def words(s): return re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',re.sub(r'<script.*?</script>','',page(s),flags=re.S)))).strip()
BAN=[r'—',r'here.s the part',r'this is the part',r'quiet part',r'why it matters',r'\bblink',r'everyone else missed',r'not just\b',r'isn.t just',r'a testament',r'nestled',r'vibrant',r'bustling',r'hidden gem',r'\bdelve',r'in the heart of',r'whether you.re',r'look no further']
def lint(s):
    w=words(s); out=[(b,[m.group(0) for m in re.finditer(b,w,re.I)][:4]) for b in BAN if re.search(b,w,re.I)]
    names=[i['name'] for x in s['sections'] for i in x['items']]; pins=[p[1] for p in s['map']['spots'] if p[1] not in s.get('plain',[])]
    if sorted(names)!=sorted(pins): out.append(('pins and write-ups differ',sorted(set(names)^set(pins))[:8]))
    if len(set(names))!=len(names): out.append(('repeated name',[n for n in names if names.count(n)>1][:4]))
    lk=sorted({u for u in re.findall(r'href="([^"]+)"',re.sub(r'<figure.*?</figure>','',page(s),flags=re.S)) if rival(u)})
    if lk: out.append(('links to other publications: fine for the source of a price, otherwise name them with no link',lk))
    np=[i['name'] for x in s['sections'] for i in x['items'] if not i.get('photo')]
    if np: out.append(('no photo',np))
    return len(w.split()),out

def pack(s,path):
    """writes the file that the Ghost tab turns into a draft: photos are fetched there, stored on the site, then the draft is saved"""
    import copy; s=copy.deepcopy(s); imgs=[]
    def put(p,name):
        if 'storage.ghost.io' in p['src']: p['ghost']=p['src']; return
        k=f'@@IMG{len(imgs)}@@'; imgs.append({'key':k,'url':p['src'],'name':slugify(name)[:90]+'.jpg'}); p['ghost']=k
    put(s['hero'],s['slug']+'-top')
    for sec in s['sections']:
        for it in sec['items']:
            if it.get('photo'): put(it['photo'],s.get('imgprefix','')+' '+it['name'])
    h=s['hero']; post={'title':s['title'],'slug':s['slug'],'status':'draft','custom_excerpt':s['excerpt'],'meta_title':None,'meta_description':s['meta'],'tags':[{'name':t} for t in s['tags']],'feature_image':h['ghost'],'feature_image_alt':h['alt'][:180],'feature_image_caption':caption(h),'visibility':'public'}
    d={'post':post,'lexical':lexical(s),'images':imgs}; open(path,'w').write(json.dumps(d,ensure_ascii=False)); return len(imgs),len(json.dumps(d))
