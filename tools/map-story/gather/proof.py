"""python3 proof.py story ... : reads the finished copy in each pack: unknown words, doubled words, broken tags, long sentences, phrases used too often"""
import sys,json,re,html,collections
from spellchecker import SpellChecker
sys.path.insert(0,'/home/claude/work/stories'); import kit
S=SpellChecker(); OK=set('website bartender bartenders downtown boba barista baristas hashtag speakeasy burrito burritos taco tacos tamale tamales gelato espresso cocktails jukebox rooftop streetcar parklet parklets muni bart dyke queer queers drag vegan ramen pho banh mi dim sum croissant croissants latte lattes cortado mezcal tequila michelada pupusa pupusas masa wonton wontons sourdough focaccia ube matcha mochi soju bao kombucha pinball karaoke midcentury decor repurposed onscreen offscreen storefront storefronts carryout takeout bougainvillea succulents rosé sauna cardholders arcadey teenage'.split())
G=collections.Counter()
for k in sys.argv[1:]:
    d=json.load(open(f'/home/claude/up/n20/{k}.json')); t=json.dumps(d['lexical'],ensure_ascii=False)
    P=[]; 
    def walk(n):
        if n.get('type') in('paragraph','extended-heading','heading'): P.append(''.join(x(c) for c in n.get('children',[])))
        elif n.get('type')=='image': P.append(re.sub('<[^>]+>','',n.get('caption','')))
        elif n.get('type')=='html': P.append(' '.join(re.findall(r'"([^"]{3,})"',n['html'])))
        else:
            for c in n.get('children',[]): walk(c)
    def x(c): return c['text'] if c.get('type')=='text' or 'text' in c else ''.join(x(q) for q in c.get('children',[]))
    walk(d['lexical']['root']); P=P[:-1]
    T='\n'.join(P); T=html.unescape(T); w=re.findall(r"[a-zà-ÿ][a-zà-ÿ'’]+",re.sub(r'https?://\S+','',T)); w=[q for q in re.findall(r"(?<![A-Za-z0-9@./&'’-])[a-zà-ÿ][a-zà-ÿ'’]+(?![A-Za-z0-9@./])",T)]
    bad=[q for q in S.unknown([re.sub(r"['’](s|d|ll|re|ve|t|m)?$",'',q) for q in w]) if q and q not in OK and len(q)>2]
    print('==',k,'| odd words:',' '.join(sorted(bad))[:900])
    for m in re.finditer(r'\b(\w+) \1\b',T):
        if m.group(1).lower() not in('that','had','ha','bye','so','very','no','paris'): print('   doubled:',T[max(0,m.start()-30):m.end()+20].replace('\n',' / '))
    for m in re.finditer(r'  +| ,| \.(?!\w)|,,|\.\.(?!\.)|\?\.|[“”]\s*[“”]',T): print('   spacing:',repr(T[max(0,m.start()-25):m.end()+20]))
    for m in re.finditer(r'<(?!/?(a|em|strong)\b)[^>]*>|\{W\}|\\u|None\b',T): print('   leftover:',repr(T[max(0,m.start()-20):m.end()+20]))
    for p in P:
        for s in re.split(r'(?<=[.!?])\s',p):
            if len(s.split())>58 and '|' not in s: print('   long:',s[:120])
    for m in re.finditer(r"(?i)(which is [\w' ]{3,24}|you'll [\w' ]{3,18}|the kind of [\w ]{3,12}|on purpose|the way you|as if)",T): G[m.group(0).lower()[:16]]+=1
print('often:',[(a,b) for a,b in G.most_common(14)])
