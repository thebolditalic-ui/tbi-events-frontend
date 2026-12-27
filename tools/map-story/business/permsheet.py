"""python3 permsheet.py : one row for each business whose photos are in a map, in the order the maps run, as an .xlsx to bring into the 2027 sheet"""
import json,glob,re,collections,sys
from urllib.parse import urlparse
from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment,Border,Side
from openpyxl.worksheet.datavalidation import DataValidation
M=['January','February','March','April','May','June','July','August','September','October','November','December']
D={l.split()[0]:l.split()[1] for l in open('drafts.txt') if l.strip()}
IDEA={'sauna':8,'learn':9,'croissant':94,'burger':66,'diner':70,'vegan':3,'japan':28,'oldest':92,'taco':41,'roof':72,'books':21,'stairs':62,'late':12,'alone':14,'sfo':36,'ti':54,'hot':102,'b2b':40,'cake':105,'sour':93}
NAME={'sauna':'Saunas and bathhouses','learn':'Where to learn to make something','croissant':'Croissants','burger':'Burgers','diner':'Diners','vegan':'Vegan','japan':'Japantown','oldest':'Oldest restaurants','taco':'Tacos','roof':'Rooftops','books':'Bookstores','stairs':'Tiled staircases','late':'Late-night food','alone':'Where to eat alone','sfo':'Inside SFO','ti':'Treasure Island','hot':'Hot springs','b2b':'Bay to Breakers','cake':'Cake','sour':'Sourdough'}
mon=dict(vegan=1,sauna=1,learn=1,late=2,alone=2,books=3,japan=4,sfo=5,b2b=5,taco=5,cake=6,ti=7,stairs=7,burger=8,diner=8,roof=9,oldest=11,sour=11,croissant=11,hot=12)  # the Month column of the San Francisco tab
C=json.load(open('contacts.json'))
rows=[]
for k in IDEA:
    for x in json.load(open(f'perm_{k}.json')): rows.append(dict(x,f=k))
SAME={'Thorough Bread and Pastry':'Thorough Bread'}
for x in rows: x['who']=SAME.get(x['by'],x['by'])
MAIL={'Kaiyō Rooftop':'','Fiorella Sunset':'',"Flipper's Gourmet Burgers":'','Avila Hot Springs':'','San Francisco International Airport':'','SFO Wag Brigade':'','SFO Museum':'curator@flysfo.com','California State Parks':'pubinfo@parks.ca.gov','Salesforce Park':'info@tjpa.org','Sharon Art Studio':'info@sharonartstudio.org','Starter Bakery':'info@starterbakery.com','Treasure Island San Francisco':'retail@tisf.com','Treasure Island Wines':'info@tiwines.net',"Mr. Charlie's":'sf@mrcharlies.co','Tartine':'info@tartinemanufactory.com','Indian Springs':'reservations@indianspringscalistoga.com','Bird & Beckett':'eric@birdbeckett.com','SCRAP':'scrap@scrap-sf.org','Layonna':'info@layonnas.com','Rintaro':'info@izakayarintaro.com','Sierra Hot Springs':'info@sierrahotsprings.org','City Lights':'staff@citylights.com','Verjus':'press@verjuscave.com','Absinthe':'press@absinthegroup.com','Cotogna':'press@cotognasf.com','Gold Bar Whiskey':'hello@goldbarwhiskey.com','The Civic Kitchen':'media@civickitchensf.com','Heirloom Cafe':'stephen@heirloom-sf.com','Mersea':'ian@mersea.restaurant','Alchemy Springs':'info@alchemysprings.com','Lori\'s Diner':'sutter@lorisdiner.com'}
IG={'Fior d\'Italia':'','Fiorella Sunset':'fiorellaitalian','ImagiKnit':'theimagiknit',"Original Joe's":'','Mersea':'merseasf','Treasure Island Museum':'treasureislandmuseum'}
badig=re.compile(r'^(t51\.|hphotos|wix$|vp$|qprx3)')
NOTE={'San Francisco International Airport':'One ask covers all 15.','Treasure Island San Francisco':"The island's developer. One ask covers all 8.",'SFO Museum':'Part of the airport, with its own staff.','SFO Wag Brigade':"The airport's therapy dogs. The airport can probably say yes for all of it.",'Gyro Xpress':'This photo already ran in our 2024 late-night story.','Toyose':'This photo already ran in our 2024 late-night story.',"Yvonne's Southern Sweets":"Her Instagram says she's away until Feb. 1, 2027.",'Josey Baker Bread':"The Mill burned in June 2026. He's baking at Saltwater Bakeshop for now.",'Cotogna':"The photo at the top of the map. It isn't one of the 24 places.",'Hotel VIA':"The photo at the top of the map. The roof's for guests only.",'California State Parks':'For Grover Hot Springs.','The East Cut':'For the new stairway at 388 Beale.','Glen Park Beautiful':'For the Burnside steps.'}
order={k:i for i,k in enumerate(sorted(IDEA,key=lambda k:(mon[k],IDEA[k])))}
own=collections.OrderedDict()
for x in sorted(rows,key=lambda x:(order[x['f']],x['who'].lower())): own.setdefault(x['who'],[]).append(x)
wb=Workbook(); ws=wb.active; ws.title='Photo permissions'
H=['Status','Whose photo','Runs first in','Map','Email','Instagram','Website','The photo','How many','Also in','Note']
n0=4; last=n0+len(own)-1
ws['B1']=f'="To ask: "&COUNTIF(A{n0}:A{last},"To ask")&". Asked: "&COUNTIF(A{n0}:A{last},"Asked")&". Yes: "&COUNTIF(A{n0}:A{last},"Yes")&". No: "&COUNTIF(A{n0}:A{last},"No")'
ws['B1'].font=Font(bold=True)
for c,h in enumerate(H,1):
    q=ws.cell(3,c,h); q.font=Font(bold=True); q.fill=PatternFill('solid',fgColor='F3E3BE'); q.alignment=Alignment(vertical='center')
link=Font(color='1155CC',underline='single')
def put(r,c,t,u=None):
    q=ws.cell(r,c,t); q.alignment=Alignment(vertical='top',wrap_text=c in (4,10,11))
    if u: q.hyperlink=u; q.font=link
    return q
stats=collections.Counter()
for r,(who,L) in enumerate(own.items(),n0):
    c=C.get(who) or C.get(L[0]['by']) or {}; f=L[0]['f']; maps=[]; [maps.append(x['f']) for x in L if x['f'] not in maps]
    em=MAIL.get(who,(c.get('email') or [''])[0]); em=re.sub(r'[^\x21-\x7e]|\\.*$','',em)
    ig=IG.get(who, c.get('ig') or next((g for g in (c.get('igs') or []) if not badig.search(g)),''))
    web=c.get('contact') or c.get('web') or ''
    photos=[]; [photos.append(x['page']) for x in L if x['page'] not in photos]
    put(r,1,'To ask'); put(r,2,who); put(r,3,M[mon[f]-1]); put(r,4,NAME[f],f'https://www.thebolditalic.com/p/{D[f]}/')
    put(r,5,em or None,'mailto:'+em if em else None); put(r,6,'@'+ig if ig else None,f'https://www.instagram.com/{ig}/' if ig else None)
    put(r,7,('Contact page' if c.get('contact') else 'Website') if web else None,web or None); put(r,8,'See it',photos[0]); put(r,9,len(L)); put(r,10,', '.join(NAME[m] for m in maps[1:]) or None); put(r,11,NOTE.get(who))
    stats['email']+=bool(em); stats['ig']+=bool(ig); stats['web']+=bool(web); stats['none']+=not (em or ig or web)
    if not (em or ig or c.get('contact')): stats['thin']+=1
dv=DataValidation(type='list',formula1='"To ask,Asked,Yes,No"',allow_blank=True); ws.add_data_validation(dv); dv.add(f'A{n0}:A{last}')
for c,w in zip('ABCDEFGHIJK',(10,30,13,26,34,26,13,9,10,30,48)): ws.column_dimensions[c].width=w
ws.freeze_panes='C4'; out='photo-permissions.xlsx'; wb.save(out)
print(len(own),'to ask,',len(rows),'photos;',dict(stats),'rows',n0,last); print([(k,M[mon[k]-1]) for k in sorted(order,key=order.get)])
print(collections.Counter(M[mon[L[0]['f']]-1] for L in own.values()))
