# the two canvas boards: all 15 for San Francisco, and the ten holidays for Los Angeles
import json,os,sys
ids=json.load(open('web/ids.json')) if os.path.exists('web/ids.json') else {}
SAME={'clover-la':'clover-sf','pride-la':'pride-sf'}
u=lambda n:(lambda m:'/_blob/'+ids.get(m,'LOCAL-'+m))(SAME.get(n,n))
H=json.load(open('web/h.json'))
YR=[('denim','Raw denim','Levi’s started here. The bottom is a frayed hem.','Dark blue denim with orange stitching, copper rivets and two front pockets',('#F2A65A','#A85F22','#1B2347')),
('ladies','Painted Ladies','All seven of them, one shingle pattern each. The bottom is the last row of shingles.','Seven bands of painted wood shingles with cream trim between them',('#F7C45F','#A9792A','#302B2B')),
('parrots','Wild parrots','The Telegraph Hill flock on a Muni wire, with one on the logo. The wire is the bottom line.','Green and red parrots and one pigeon sitting on a wire in front of a pale sky',('#E2412F','#98251A','#302B2B')),
('bridge','International Orange','Golden Gate Bridge steel. The bottom steps down like the bridge towers.','Orange riveted steel panels with ribs of different lengths',('#FFD98A','#8E3A12','#302B2B')),
('tide','Ocean Beach','From straight above, with three surfers. The foam runs into the menu.','Green ocean water from above with three surfers and white foam washing up',('#FFE29A','#B98B3E','#302B2B'))]
HO=[('lion','Lunar New Year','Feb. 5–12, then Feb. 15–21','A lion dancer’s scales and fur.','Red and gold scales with a white fur trim hanging below',('#FFD257','#9A6512','#302B2B')),
('valentine','Valentine’s Day','Feb. 13–14','Black lace on red satin.','Folds of red satin with a scalloped black lace edge',('#FFC2CC','#A83A50','#302B2B')),
('clover','St. Patrick’s Day','March 13–17','A patch of clover. One of them has four leaves.','A thick patch of green clover',('#FFD95C','#8D6F18','#302B2B')),
('pride','Pride','All of June','Feather boas in the eight colors of the first Pride flag, from 1978.','Eight rows of feathers in pink, red, orange, yellow, green, turquoise, indigo and violet',('#FFF3C4','#7A3FA0','#302B2B')),
('fourth','Fourth of July','July 1–4','Fireworks in the fog, over pleated bunting.','Blurry fireworks in fog above red, white and blue bunting',('#FFD27A','#A8752A','#302B2B')),
('halloween','Halloween','Oct. 22–31','A furry monster. The menu is its bottom row of teeth.','Orange monster fur with green eyes and a row of teeth',('#B9E05A','#56761B','#302B2B')),
('pie','Thanksgiving','Nov. 18–28','Pumpkin pie with a crimped crust.','Pumpkin filling with pastry leaves and a crimped pie crust',('#FFD98A','#9A5A1E','#302B2B')),
('knit','Christmas','Dec. 10–25','An ugly sweater with Sutro Tower, a cable car and a crab.','A red knitted sweater with Sutro Tower, a cable car, Victorians, a bridge and a crab',('#FFD873','#98701C','#302B2B')),
('hanukkah','Hanukkah','Dec. 26–30','Nine candles, and the wax runs down over the menu.','Nine lit blue candles at night with wax dripping below them',('#FFD98A','#9A6A24','#302B2B')),
('mirror','New Year’s','Dec. 31–Jan. 2','A mirror ball, with its smallest tiles hanging in scallops.','Rows of silver mirror tiles with scalloped strands of small tiles hanging below',('#FFD98A','#8A6A2E','#302B2B'))]
LA={'lion':('Purple and gold.','Purple and gold scales with a white fur trim hanging below',None),
'valentine':('Red lace on pink satin.','Folds of pink satin with a scalloped red lace edge',None),
'clover':('Same as San Francisco.',None,None),'pride':('Same as San Francisco.',None,None),
'fourth':('Clear skies and palm trees.','Fireworks and palm trees in a clear night sky above red, white and blue bunting',None),
'halloween':('Purple fur and yellow eyes.','Purple monster fur with yellow eyes and a row of teeth',None),
'pie':('Purple sweet potato.','Purple sweet potato filling with pastry leaves and a crimped pie crust',None),
'knit':('Palm trees, a lowrider, surfboards and a big donut.','A teal knitted sweater with palm trees, a lowrider, surfboards, sunglasses and a donut',None),
'hanukkah':('Purple candles.','Nine lit purple candles at night with wax dripping below them',None),
'mirror':('A gold one.','Rows of gold mirror tiles with scalloped strands of small tiles hanging below',None)}
T='https://www.thebolditalic.com/'
HEART='<svg aria-hidden="true" width="18" height="16" viewBox="0 0 18 16"><path d="M9 15.400C3.600 11.200 .600 8.300 .600 4.900 .600 2.400 2.500 .600 4.800 .600 6.500 .600 8 1.500 9 3 10 1.500 11.500 .600 13.200 .600c2.300 0 4.200 1.800 4.200 4.300 0 3.400-3 6.300-8.400 10.500Z" fill="#DD2E44"></path></svg>'
pc=lambda v,t:f'{v/t*100:.4f}'.rstrip('0').rstrip('.')+'%'
cq=lambda v:f'{v/14.40:.4f}'.rstrip('0').rstrip('.')+'cqw'
HEART=HEART.replace('<svg aria-hidden="true" width="18" height="16" ','<svg aria-hidden="true" style="width: 1.2em; height: auto" ')
def nav(c):
    la=c=='la'
    L=[('About Us',T+'about/'),('Going Out','https://events.thebolditalic.com/la/' if la else 'https://events.thebolditalic.com'),('I '+HEART+(' LA' if la else ' SF'),T+('tag/i-love-los-angeles/' if la else 'tag/i-love-san-francisco/')),('Food &amp; Drink',T+('la-food-and-drink/' if la else 'tag/food-and-drink/')),('LGBTQ+',T+('la-lgbtq/' if la else 'tag/lgbtq/')),('Get Our Newsletter',T+'subscribe/')]
    return f'<nav aria-label="Main menu" style="position: absolute; left: 0; right: 0; top: {pc(209,264)}; height: {pc(55,264)}; display: flex; justify-content: center; align-items: center; gap: {cq(46)}; border-bottom: 1px solid #1E1B1B; font: 800 {cq(15)}/1 \'Playfair Display\', Georgia, serif; letter-spacing: .06em; text-transform: uppercase; white-space: nowrap">\n'+'\n'.join(f'<a href="{h}"'+(f' aria-label="I love {"LA" if la else "SF"}" style="display: inline-flex; align-items: center; gap: .4em"' if 'svg' in t else '')+f'>{t}</a>' for t,h in L)+'\n</nav>'
GL='<svg aria-hidden="true" style="width: 46%%; height: auto" viewBox="0 0 21 21" fill="none"><path d="M15.640 14.408L19.600 19.003L18.900 19.710L14.304 15.744C12.850 16.908 11.006 17.604 9 17.604C4.308 17.604 .500 13.796 .500 9.104C.500 4.412 4.308 .604 9 .604C13.692 .604 17.500 4.412 17.500 9.104C17.500 11.110 16.804 12.954 15.640 14.408Z" fill="#ffffff" stroke="%s"></path></svg>'
def strip(n,k,name,dates,note,alt,btn,c):
    city='Los Angeles' if c=='la' else 'San Francisco'
    top=f'\n<img src="{u("parrot-top")}" alt="" style="position: absolute; left: {pc(820,1440)}; top: {pc(20,264)}; width: {pc(42,1440)}; height: auto">' if k=='parrots' else ''
    d=f'<span style="font-weight: 700; color: #1E1B1B">{dates}.</span> ' if dates else ''
    return f'''<section aria-label="{name}" style="margin: 0 0 52px">
<div style="display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 14px; padding: 0 clamp(16px, 2.78cqw, 48px) 14px">
<h3 style="margin: 0; font: 800 24px/1.2 'Playfair Display', Georgia, serif; font-variant-numeric: lining-nums; white-space: nowrap">{n}. {name}</h3>
<p style="margin: 0; font-size: 17px; line-height: 1.4; color: #5E554A">{d}{note}</p>
</div>
<div style="position: relative; width: 100%; aspect-ratio: 1440 / 264; background: #ffffff; overflow: hidden">
<img src="{u(k+'-'+c)}" alt="{alt}" style="position: absolute; left: 0; top: 0; width: 100%; height: auto">
<img src="{u(k+'-logo-'+c)}" alt="The Bold Italic, {city}" style="position: absolute; left: {pc(550,1440)}; top: {pc(55,264)}; width: {pc(340,1440)}; height: auto">{top}
<button type="button" aria-label="Search" style="position: absolute; left: {pc(1276,1440)}; top: {pc(127,264)}; width: {pc(46,1440)}; aspect-ratio: 1 / 1; padding: 0; border: 1px solid {btn[1]}; border-radius: 50%; background: {btn[0]}; box-shadow: 1px 2px 0 {btn[1]}; display: flex; align-items: center; justify-content: center; cursor: pointer">{GL%btn[2]}</button>
{nav(c)}
</div>
</section>'''
def board(fn,title,body,h):
    s=f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700;800&amp;family=Quattrocento+Sans:wght@400;700&amp;display=swap">
<style>
body{{margin:0;background:#FFF6E6}}*{{box-sizing:border-box}}img{{display:block}}
a{{color:#1E1B1B;text-decoration:none}}a:hover{{text-decoration:underline;text-underline-offset:6px;text-decoration-thickness:2px}}a:focus-visible,button:focus-visible{{outline:3px solid #1E1B1B;outline-offset:3px}}button:hover{{filter:brightness(1.06)}}
</style>
</helmet>
<div class="root" style="container-type: inline-size; padding: 44px 0 8px; background: #FFF6E6; color: #1E1B1B; font-family: 'Quattrocento Sans', Arial, sans-serif; font-size: 16px; line-height: 1.5; overflow: hidden">
{body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1440,"height":{h}}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
    open(f'root/project/{fn}.dc.html','w').write(s)
h2=lambda t,mt=0:f'<h2 style="margin: {mt}px clamp(16px, 2.78cqw, 48px) 26px; padding-top: {28 if mt else 0}px; border-top: {"1px solid #1E1B1B" if mt else "0"}; font: 800 38px/1.2 \'Playfair Display\', Georgia, serif">{t}</h2>'
hh={'Main':5800,'LosAngeles':3900,**(json.load(open('web/boards.json')) if os.path.exists('web/boards.json') else {})}
A=[h2('New year-round header')]+[strip(i+1,k,n,'',t,a,b,'sf') for i,(k,n,t,a,b) in enumerate(YR)]+[h2('Holidays',12)]+[strip(i+6,k,n,d,t,a,b,'sf') for i,(k,n,d,t,a,b) in enumerate(HO)]
board('Main','All 15 headers','\n\n'.join(A),hh['Main'])
B=[h2('The holidays in Los Angeles')]+[strip(i+6,k,n,d,LA[k][0],LA[k][1] or a,b,'la') for i,(k,n,d,t,a,b) in enumerate(HO)]
board('LosAngeles','The holidays in Los Angeles','\n\n'.join(B),hh['LosAngeles'])
json.dump({"v":3,"createdOnFiles":{"v":1,"at":"2027-01-02T01:20:00Z"},"title":"Bold Italic headers: year-round and holidays","launch":{"view":"focused","file":"Main.dc.html"},"pages":[],"boards":{"Main.dc.html":{"x":0,"y":0,"w":1440,"h":hh['Main'],"title":"All 15 headers","expand":"fill"},"LosAngeles.dc.html":{"x":1520,"y":0,"w":1440,"h":hh['LosAngeles'],"title":"The holidays in Los Angeles","expand":"fill"}},"order":["Main.dc.html","LosAngeles.dc.html"],"notes":{},"designSystems":[]},open('root/project/canvas.json','w'),ensure_ascii=False)
print('boards written', {f:os.path.getsize('root/project/'+f) for f in os.listdir('root/project')})
