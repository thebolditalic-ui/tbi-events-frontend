# Kept as a pattern for new map stories. The .json files it opens are lists of photos that photos.py found (each one has full, w, h, by, page, lic);
# they are not kept here. Saul edits the drafts in Ghost, so Ghost has the real version of this story.
import json,sys; sys.path.insert(0,'/home/claude/work/stories'); sys.path.insert(0,'/home/claude/work/build'); import kit,cm as W
B='/home/claude/work/build/s1906/'; J=json.load(open(B+'ph.json')); K=json.load(open(B+'phb.json')); C=json.load(open(B+'phc.json')); LL=json.load(open(B+'spots.json'))
def fl(x,cap,alt): return dict(src=x['full'],w=x['w'],h=x['h'],alt=alt,cap=cap,by=x['by'].split(' - 12M')[0].replace(' Digital Collections','').strip(),page=x['page'],lic=x['lic'])
def wm(name,w,h,by,lic,cap,alt,tw=1280):
    big=w>tw; n=name.replace(' ','_'); src=W.url(name,tw) if big else W.url(name)
    if len(n)>160: src=src[:src.rindex('/')+1]+f'lossy-page1-{tw}px-thumbnail.tif.jpg'
    return dict(src=src,w=tw if big else w,h=round(h*tw/w) if big else h,alt=alt,cap=cap,by=by,page=W.page(name),lic=lic)
CATS=[['a','Came through it','#2F7F79'],['b','Burned, then put back','#E9B03A'],['c','The fire went around it','#2F5D8C'],['d','Moved, or gone since','#7A6A8A']]
A=[]
def a(sec,cat,name,ll,line,card,go,photo,*text): A.append((sec,cat,name,tuple(LL[ll]) if isinstance(ll,str) else ll,line,card,go,photo,list(text)))
s='It burned all around them'
a(s,'a','The Old Mint','Old Mint','SoMa · 88 Fifth St. · Built in 1874','One of the holes in the red','88 5th St, San Francisco, CA 94103',
 fl(J['mint'][1],'In 1906.','The Mint building in 1906 with rubble in the street and horse carts out front'),
 "There was $300 million in here that morning, by one count a third of all the gold the country had. The fire melted the glass out of the windows and made the stone explode off the walls, and the Mint stayed put. It's one of the holes in the red.")
a(s,'a','The post office at Seventh and Mission','Post Office','SoMa · 95 Seventh St. · Now a federal courthouse','The postal workers stayed and lost one room','95 7th St, San Francisco, CA 94103',
 fl(J['post'][0],'','The carved granite front of the Browning federal courthouse'),
 "Another hole. The people who worked here stayed to fight the fire, and they lost exactly one room. It's a federal courthouse now, and the room is Courtroom 3.")
a(s,'a','The Hotaling Building','Hotaling','Jackson Square · 451 Jackson St. · Built in 1866','Full of whiskey','451 Jackson St, San Francisco, CA 94111',
 fl(J['hotaling'][1],'','The pale green Italianate front of 451 Jackson Street behind a tree'),
 'It was full of whiskey. A mile of fire hose, run all the way over from the wharf, saved it, and a lot of churches weren\'t so lucky. Charles K. Field wrote the poem about that, and it\'s on a plaque there now: "If, as they say, God spanked the town / For being over-frisky, / Why did He burn His churches down / And spare Hotaling\'s whiskey?"')
a(s,'a','The Golden Era Building and its neighbors',(37.79607,-122.40336),'Jackson Square · 722 to 732 Montgomery St. · Built in the 1850s','It had already lost one building to a fire','732 Montgomery St, San Francisco, CA 94111',
 wm('722-728 Montgomery St - Belli and Genella buildings and 732 Montgomery St - Golden Era Building.jpg',4896,3672,'Douglaswth','CC BY-SA 4.0','','Three old brick buildings in a row on Montgomery Street in Jackson Square'),
 "This row goes back to the Gold Rush. The Golden Era Building went up in 1852 on top of what was left of the last one, which burned in the fire of 1851, so it came into this with some experience.")
a(s,'a','The Audiffred Building','Audiffred','Embarcadero · 1 Mission St. · Built in 1889','Saved by a bartender','1 Mission St, San Francisco, CA 94105',
 fl(J['audiffred'][2],'','The brick Audiffred Building with its mansard roof at Mission Street and the Embarcadero'),
 "The fire department was about to blow it up, to give the fire nothing to burn. The bartender downstairs, at a place called the Bulkhead, offered every fireman two quarts of whiskey, plus a fire cart full of wine, to leave it alone. It's still there.")
a(s,'a','The Ferry Building',(37.7955,-122.3937),'Embarcadero · 1 Ferry Building · Built in 1898','The way out of town','1 Ferry Building, San Francisco, CA 94111',
 fl(J['ferry'][6],'Tents out front, scaffolding on the tower.','People and tents in front of the Ferry Building after the 1906 earthquake'),
 "The tower needed some scaffolding, and the ferries kept running. That was lucky, because they were how a lot of San Francisco got out of San Francisco.")
a(s,'a',"Lotta's Fountain",(37.7881,-122.4034),'Market Street at Kearny · A gift from 1875','People still show up at 5:12 a.m.',"Lotta's Fountain, Market St & Kearny St, San Francisco, CA 94104",
 fl(J['lotta'][3],'At the anniversary, singing "San Francisco."',"A crowd gathers in the dark around Lotta's Fountain"),
 "This is where people came to find each other afterward. There's been a ceremony about it since 1919: every April 18, a crowd shows up at 5:12 in the morning, some of them in hats. The last two survivors died after the 2015 one. Everybody came back in 2016 anyway.")
s='Burned, then put back'
a(s,'b','The Fairmont','Fairmont','Nob Hill · 950 Mason St. · Opened in 1907, a little late','It was almost done','950 Mason St, San Francisco, CA 94108',
 wm('San Francisco Earthquake of 1906, An area in the vicinity of California and Mason Streets with the Fairmont Hotel in... - NARA - 531067.tif',2000,1648,'H.D. Chadwick/National Archives','Public domain','The Fairmont, in the back, in 1906.','The burned-out Fairmont Hotel stands alone above ruins on Nob Hill in 1906'),
 "The hotel was almost finished. The walls stood, and the inside burned. The owners hired Julia Morgan to repair it, because she knew reinforced concrete when hardly anybody did, and it opened in 1907.")
a(s,'b','The Flood Mansion','Flood Mansion','Nob Hill · 1000 California St. · Built in 1886','The only mansion left on Nob Hill','1000 California St, San Francisco, CA 94108',
 fl(J['floodm'][6],'','The brownstone Flood Mansion behind the green lawn of Huntington Park'),
 "Nob Hill used to be covered in mansions, and the other ones were made of wood. This one is brownstone. It burned out inside, and it's been the Pacific-Union Club ever since they fixed it.")
a(s,'b','The St. Francis','St. Francis Hotel','Union Square · 335 Powell St. · Built in 1904','John Barrymore was up late','335 Powell St, San Francisco, CA 94102',
 fl(J['stfrancis'][2],'Being put back together.','The St. Francis Hotel on Union Square with scaffolding for a new wing'),
 "The earthquake scared the guests and hardly hurt the hotel. John Barrymore was one of the guests, and he was up with a young woman and some champagne. The fire got to Union Square about an hour after midnight, and that was that for the inside.")
a(s,'b','The Shreve Building','Shreve','Union Square · 200 Post St. · Open for one month','The vault took three weeks to cool','200 Post St, San Francisco, CA 94108',
 wm('Shreve Building Amid Ruins of San Francisco 1906 earthquake.jpg',1024,819,'Merlix.com','CC BY-SA 2.0','','The Shreve Building standing over blocks of rubble in 1906'),
 "It had been open for a month. As the fire came, the staff ran the silver and the jewels into the vault. Then everybody had to wait three weeks for the vault to cool off enough to open. Most of it was fine.")
a(s,'b','The Flood Building','Flood Building','Union Square · 870 Market St. · Built in 1904','On the site of the last big fire','870 Market St, San Francisco, CA 94102',
 fl(J['flood'][2],'','The curved corner of the Flood Building at Powell and Market streets'),
 "The big one with the round corner at Powell and Market, which you've walked past on the way to the cable cars. It was two years old, and it had replaced a hotel that burned down in 1898. It stood up to all of it, and fixing the inside took another two years.")
a(s,'b','The Hibernia Bank','Hibernia','Tenderloin · 1 Jones St. · Built in 1892','Open again in five weeks','1 Jones St, San Francisco, CA 94102',
 fl(J['hibernia'][1],'','The domed corner of the Hibernia Bank at Jones and Market streets'),
 "The fire did some damage, and the bank was open again on May 25, five weeks later. People needed their money.")
a(s,'b','The old Chronicle Building','Chronicle','Market Street at Kearny · 690 Market St.',"It's a Ritz-Carlton now",'690 Market St, San Francisco, CA 94104',
 fl(J['chronicle'][0],'The new Chronicle Building in 1906.','A tall burned-out building stands beside collapsed walls in 1906'),
 "The newspaper's building came through the earthquake, and then the fire cleaned out the inside. Since then it has been fixed, covered in aluminum and porcelain, uncovered, and made eight stories taller. It's a Ritz-Carlton residence club now.")
a(s,'b','The Call Building','Call','Market Street at Third · 703 Market St. · Now Central Tower',"It's the one on fire in the photos",'703 Market St, San Francisco, CA 94103',
 wm('Call Bldg on fire, San Francisco earthquake cph.3b04298.jpg',5887,4382,'A. Blumberg','Public domain','April 18, 1906.','Smoke pours from the domed Call Building on Market Street in 1906'),
 "It's the tower that's burning in all the photos. It was the tallest thing west of Chicago, it burned from top to bottom, and it didn't fall. The Call was publishing out of it again in six months. The dome came off in the 1930s, so there's a good chance you've walked by it and had no idea.")
a(s,'b','The Merchants Exchange','Merchants Exchange','Financial District · 465 California St. · Built in 1904','Julia Morgan moved in upstairs','465 California St, San Francisco, CA 94104',
 fl(J['merchants'][5],'The lobby.','A marble lobby with gold elevator doors in the Merchants Exchange Building'),
 "Badly damaged, and then fixed by Willis Polk with a young architect named Julia Morgan, who did the marble lobby. The earthquake had wrecked her own office, so in 1907 she moved in, up on the 13th floor, and stayed for the rest of her career.")
a(s,'b','The Mills Building','Mills','Financial District · 220 Montgomery St. · Built in 1892','Fixed by 1908','220 Montgomery St, San Francisco, CA 94104',
 wm('Mills Building (San Francisco).jpg',4155,3690,'Jet Lowe','Public domain','','The arched stone entrance and brick front of the Mills Building'),
 "Willis Polk again. He had it back together by 1908 and was still adding on to it 10 years later, which will sound familiar to anybody who has had a contractor.")
a(s,'b',"Old St. Mary's",'Old St. Marys','Chinatown · 660 California St. · Built in 1854','Read the sign under the clock','660 California St, San Francisco, CA 94108',
 fl(J['stmarys'][4],'','The brick clock tower of Old St. Marys with words under the clock'),
 'It stood through the earthquake, and a day later the fire took everything but the brick walls and the tower. The sign under the clock says "Son, observe the time and fly from evil." That was for the men going to the brothels across the street, in the 1850s, but you can see how it might have landed.')
a(s,'b','The front of the Emporium','Emporium','Mid-Market · 835 Market St. · Built in 1896','Gutted twice','835 Market St, San Francisco, CA 94103',
 fl(J['emporium'][1],'','The long white stone front of the Emporium on Market Street'),
 "The store stood up to the earthquake, burned in the fire, and was back by 1908. A century later they gutted it again, on purpose, kept the dome and this wall, and put a mall behind it. The wall has outlasted every idea anybody has had for it.")
a(s,'b','Columbus Tower','Columbus Tower','North Beach · 916 Kearny St. · Finished in 1907','It was a construction site','916 Kearny St, San Francisco, CA 94133',
 fl(J['columbus'][8],'','The green copper Columbus Tower with the Transamerica Pyramid behind it'),
 "It was a construction site that morning, and then it was a mess. They finished it the next year anyway.")
s='The fire went around it'
a(s,'c','The top of Russian Hill','Atkinson','Russian Hill · 1032 Broadway · The Atkinson House','The biggest hole in the red','1032 Broadway, San Francisco, CA 94133',
 wm('Vallejo Street Crest in Russian Hill, 1906 after the earthquake.png',1452,1160,'James O. Rue','Public domain','1906.','Houses still stand on the crest of Russian Hill above burned-out blocks in 1906'),
 "The biggest hole in the red. A few houses up here were still standing when everything around them wasn't, and the Atkinson House, at 1032 Broadway, still is. It had its own fire, on the top floor, in 1931. It got through that one too.")
a(s,'c','The octagon house on Green Street','Octagon','Russian Hill · 1067 Green St. · Built in 1857','One of two left in the city','1067 Green St, San Francisco, CA 94133',
 fl(K['octagon'][2],'','A white eight-sided house with a mansard roof behind hedges on Green Street'),
 "Eight sides, and none of them burned. There are only two of these left in San Francisco.")
a(s,'c','Napier Lane','Napier','Telegraph Hill · Off the Filbert Steps','Possibly saved by wine','Napier Ln, San Francisco, CA 94133',
 fl(C['napier'][4],'','A yellow cottage and a narrow wooden walkway on Napier Lane'),
 "The fire never got to this side of Telegraph Hill. The story up here is that the water ran out, so the Italian families soaked their blankets in homemade wine and beat out the sparks. Nobody can prove it, and we're choosing to believe it. The sidewalk is still made of wood.")
a(s,'c','The Haas-Lilienthal House','Haas','Pacific Heights · 2007 Franklin St. · Built in 1886','The fire stopped a block away','2007 Franklin St, San Francisco, CA 94109',
 fl(K['haas'][1],'','The gray-green Haas-Lilienthal House with its round tower on Franklin Street'),
 "The family watched the fire from the roof until the city made them leave. It was finally stopped at Van Ness, one block away.")
a(s,'c','Mission Dolores','Mission Dolores','Mission · 3321 16th St. · Built in 1791','The little one made it','3321 16th St, San Francisco, CA 94114',
 fl(C['adobe'][0],'','The small white adobe front of Mission Dolores with wooden balcony and red roof tiles'),
 "There were two churches here. The big brick one, from 1876, was destroyed. The little adobe one, from 1791, got some cracks. To keep the fire from crossing Dolores Street and finishing the job, firefighters blew up the convent on the other side.")
a(s,'c','The golden hydrant',(37.75805,-122.42815),'Mission · 20th and Church streets','The one that worked','Golden Fire Hydrant, 20th St & Church St, San Francisco, CA 94114',
 fl(K['hydrant'][0],'','A fire hydrant painted gold on the sidewalk at 20th and Church streets'),
 "Almost every hydrant in the city was dry. A blacksmith named John Rafferty had seen this one working and knew to try it, and <a href=\"https://www.thebolditalic.com/this-golden-hydrant-saved-the-mission-the-bold-italic-san-francisco/\">it's the reason there's still a Mission</a>. Every April 18, it gets a new coat of gold paint.")
a(s,'c','The Oriental Warehouse','Oriental','South Beach · 650 Delancey St. · Built in 1867',"It's lofts now",'650 Delancey St, San Francisco, CA 94107',
 fl(K['oriental'][0],'','The brick Oriental Warehouse with painted lettering above an arched door'),
 "It was built for cargo off the Pacific Mail steamships, and until 1910, before Angel Island, it's also where people arriving from China and Japan were processed. By the city's outline, the fire stopped about 150 feet away. It's lofts now, and you can still read the sign.")
s='Moved, or gone since'
a(s,'d','Portals of the Past',(37.7705,-122.4783),'Golden Gate Park · Lloyd Lake',"Somebody's front door",'Portals of the Past, Lloyd Lake, San Francisco, CA 94118',
 wm('Willard Worden Portals of the Past 2 photos before and after move to Golden Gate Park.jpg',1443,684,'Willard Worden','Public domain','On Nob Hill, and at Lloyd Lake.','Two old photos of the same marble doorway, in ruins on Nob Hill and beside a lake'),
 "It's somebody's front door. It's all that was left of the Towne mansion, on Nob Hill, so afterward they moved it out to the park, where it has been the front door of nothing ever since.")
a(s,'d',"The Goddess of Progress's head",(37.77933,-122.41873),'Civic Center · City Hall, in the South Light Court','She used to be on top','1 Dr Carlton B Goodlett Pl, San Francisco, CA 94102',
 wm('Head of the Goddess of Progress front.JPG',2448,3264,'BrokenSphere','CC BY-SA 4.0','','The large metal head of a statue on display inside San Francisco City Hall'),
 "The old City Hall had a goddess on top of the dome. The building came down, and this is her head. It's on display in the new one, and it's a lot bigger than you'd think.")
a(s,'d','The earthquake shack at the zoo',(37.7325,-122.5015),'Lakeshore · San Francisco Zoo','One of 5,610','San Francisco Zoo, Sloat Blvd & Great Hwy, San Francisco, CA 94132',
 fl(K['shack'][3],'','A small green wooden cottage from 1906 beside a garden path at the San Francisco Zoo'),
 "After the fire, the Army built 5,610 little redwood and fir cottages in the parks and rented them out for $2 a month. When the camps closed, some people took theirs with them. A few are still out there pretending to be regular houses. This one doesn't have to pretend anymore, but you do need a zoo ticket. There are two more in the Presidio, behind the old post hospital, and those are free.")
a(s,'d','The Montgomery Block','Pyramid','Financial District · 600 Montgomery St. · 1853 to 1959','Beat the fire, lost to a parking lot','600 Montgomery St, San Francisco, CA 94111',
 fl(K['mblock'][4],'In 1856.','An 1856 photo of the four-story Montgomery Block with awnings along the street'),
 "San Francisco's first fireproof building, from 1853, and in 1906 it proved it. We tore it down in 1959 for a parking lot. The Transamerica Pyramid came later, and it's standing in that little hole in the red.")
a(s,'d','The Cliff House','Cliff House','Ocean Beach · 1090 Point Lobos Ave.','Made it one more year','1090 Point Lobos Ave, San Francisco, CA 94121',
 fl(K['cliff'][0],'A postcard of it.','A colored postcard of the old Cliff House on fire above the ocean'),
 "The big fancy one, from 1896. It came through the earthquake with hardly a scratch. It burned down on September 7, 1907.")
INTRO={'Burned, then put back':["The shaking didn't knock these down. The fire took everything inside them, and then somebody looked at what was left and said, sure, we can work with that."]}
secs=[]; spots=[]
for sec,cat,name,ll,line,card,go,photo,text in A:
    if not secs or secs[-1]['h2']!=sec: secs.append({'h2':sec,'items':[],**({'intro':INTRO[sec]} if sec in INTRO else {})})
    bits=line.split(' · '); secs[-1]['items'].append({'name':name,'line':line,'photo':photo,'text':text}); spots.append([cat,name,ll[0],ll[1],' · '.join(bits[:2]),card,'',go])
story=dict(title="What Survived 1906: A Map of the San Francisco That Didn't Burn",slug='what-survived-1906-san-francisco-map',imgprefix='What survived 1906',
 excerpt='A mint, a hydrant, a lot of whiskey, and one house with eight sides.',metatitle='What Survived the 1906 Earthquake and Fire in San Francisco',
 meta="A map of what's still standing from the 1906 San Francisco earthquake and fire: the Mint, a whiskey warehouse, the golden hydrant, and everything that burned around them.",
 tags=['History','San Francisco','Architecture','1906 Earthquake','Homepage Story','Maps','#read-next'],
 hero=wm('San Francisco Fire Sacramento Street 1906-04-18.jpg',3599,2141,'Arnold Genthe','Public domain','Sacramento Street on the morning of April 18, 1906.','People stand and sit in Sacramento Street in 1906, watching smoke rise from the burning city',tw=1920),
 intro=["At 5:12 in the morning on April 18, 1906, the ground moved. Then the city burned for three days. More than 3,000 people died, and about four square miles of San Francisco were gone, which was most of the San Francisco there was.",
  "Except for these. The red on the map is everything that burned, from an outline the city traced off a map drawn in 1906. Look close and you'll see holes in it. A lot of the time, there was somebody standing in the hole with a hose.",
  "Here are 27 places the fire missed or couldn't finish, and five more that got moved, or made it through and then didn't last."],
 map=dict(title='The 1906 Map',cats=CATS,spots=spots,backdrop={'label':'What burned','color':'#C8472B','shape':json.load(open(B+'fire_shape.json'))},far=['Portals of the Past','The earthquake shack at the zoo','The Cliff House'],note="The burned area is the city's own outline, traced from a 1906 map by R.J. Waters & Co., so it can be off by a building or two. Portals of the Past, the zoo and the Cliff House are out west, if you scroll."),
 sections=secs,
 outro=[{'h2':'Both cities at once','text':['The photographer Shawn Clover lays pictures of the ruins over the same corners today, and <a href="https://www.thebolditalic.com/1906-earthquake-photos-merged-with-modern-san-francisco-the-bold-italic-san-francisco/">we talked to him about it</a> in 2013. It still makes your stomach drop. And if you have ever wondered whether you would have been better off here in 1906, we <a href="https://www.thebolditalic.com/1906-quake-anniversary-life-in-sf-compared-then-and-now/">compared the two</a> in 2014.']}])
if __name__=='__main__': print(len(A),kit.lint(story)); print([(i['name'],i['photo']['by'],i['photo']['lic']) for x in secs for i in x['items'] if i['photo']['lic'] not in kit.LICURL]); from collections import Counter; print(Counter(x[1] for x in A))
