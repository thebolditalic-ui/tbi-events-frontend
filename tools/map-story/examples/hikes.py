# Kept as a pattern for a map with routes. The .json files it opens are photo lists from photos.py and routes from trails.py, not kept here.
# Saul edits the drafts in Ghost, so Ghost has the real version of this story.
import json,sys; sys.path.insert(0,'/home/claude/work/stories'); import kit
B='/home/claude/work/build/hikes/'; A_=json.load(open(B+'pha.json')); B_=json.load(open(B+'phb.json')); C_=json.load(open(B+'phc.json')); R=json.load(open(B+'routes_all.json'))
def fl(x,cap,alt): return dict(src=x['full'],w=x['w'],h=x['h'],alt=alt,cap=cap,by=x['by'].split(' - 12M')[0].strip(),page=x['page'],lic=x['lic'])
CATS=[['a','Basically flat','#2F7F79'],['b','Some hill','#E08A2B'],['c','Your calves will know','#B3262E']]
A=[]
def mi(n): m=R[n]['miles']; return f'{m:.1f}'.replace('.0','')
def up(n): return f"{round(R[n]['climb'],-1):,.0f} feet up"
def a(cat,name,key,where,how,climb,card,go,photo,*text):
    dist={'rt':f'{mi(key)} miles round trip','loop':f'{mi(key)}-mile loop','one':f'{mi(key)} miles one way','all':f'{mi(key)} miles'}.get(how,how)
    A.append((cat,name,key,f'{where} · {dist} · {climb or up(key)}',card,go,photo,list(text)))
a('a','Crissy Field to Fort Point','Crissy Field','Marina','rt','Flat','The bridge gets bigger the whole way','37.80661,-122.44671',
 fl(B_['crissy'][0],'','People on the sand at Crissy Field with the Golden Gate Bridge behind them'),
 "It used to be an Army airfield, which is why it's so flat. The bridge gets bigger the whole way, and then you're under it. Bring a jacket. The wind doesn't care what month it is.")
a('a','The Golden Gate Bridge','Golden Gate Bridge','Presidio','2.4 miles round trip, to the county line','Mostly flat','San Francisco ends at the second tower','Golden Gate Bridge Welcome Center, San Francisco, CA 94129',
 fl(B_['bridge'][3],'','The empty walkway along the east side of the Golden Gate Bridge'),
 "San Francisco ends at the second tower. We checked. So if you're playing by the rules, walk out there, look at Marin, and turn around. Walkers get the sidewalk that faces the city, and in the winter the gates close at 6:30 p.m.")
a('a','Sunset Dunes','Sunset Dunes','Outer Sunset','4 miles round trip','Flat','It was a highway until 2025','Lincoln Way & Great Highway, San Francisco, CA 94122',
 fl(C_['dunes'][12],'Before it was officially a park.','The empty lanes of the Great Highway beside Ocean Beach'),
 "This was the Great Highway until April 2025. Some people wanted the cars back, so everybody voted on it again last November, and it's still a park. It's two miles from Lincoln to Sloat, with the ocean right there and nothing to climb. If there's sand all over it, that's the beach trying to get its property back.")
a('a','Golden Gate Park, end to end','Golden Gate Park','Golden Gate Park','one','Downhill','Take the 5 Fulton back','McLaren Lodge, 501 Stanyan St, San Francisco, CA 94117',
 fl(A_['ggp'][5],'','People on a bench by the tulips and the Dutch Windmill in Golden Gate Park'),
 "Start at McLaren Lodge and walk to the ocean. It's downhill, and the first mile and a half is JFK Promenade, where there aren't any cars. You'll pass the dahlias, the bison and a windmill. The 5 Fulton will bring you back.")
a('a',"Heron's Head Park","Heron's Head",'Bayview','1 mile round trip','Flat','It was going to be a pier',"Heron's Head Park, San Francisco, CA 94124",
 fl(B_['hh'][3],'',"A dirt path beside the water at Heron's Head Park"),
 "It was going to be Pier 98, and then everybody gave up on it and the birds moved in. In 1998 they hauled out 5,000 tons of garbage. Now it's a skinny piece of marsh sticking out into the bay, with a path down the middle.")
a('a','Candlestick Point','Candlestick Point','Candlestick','1 mile round trip','Flat','The stadium left. The wind stayed','Candlestick Point State Recreation Area, San Francisco, CA 94124',
 fl(B_['candle'][3],'','A picnic table by the fishing pier at Candlestick Point'),
 "The stadium is gone. The wind stayed. This was California's first state recreation area in a city, and you can walk out along the water to a fishing pier and hardly see anybody.")
a('b','Lands End','Lands End','Outer Richmond','rt','','The one for people from out of town','Lands End Lookout, 680 Point Lobos Ave, San Francisco, CA 94121',
 fl(A_['lands'][1],'','Cyclists and walkers on the Lands End Trail above the water'),
 "The one you take people from out of town on, so they'll stop asking about your rent. It's an old railroad bed along the cliffs, with the bridge in front of you, and shipwrecks underneath that you can see at low tide. Stay on the trail. The cliffs are not kidding.")
a('b','Sutro Baths and Sutro Heights','Sutro Baths','Outer Richmond','loop','','A pool, and the pool guy\'s yard','Lands End Lookout, 680 Point Lobos Ave, San Francisco, CA 94121',
 fl(A_['sutro'][1],'','The ruins of Sutro Baths beside the ocean at sunset'),
 "When it opened in 1896, it was the biggest indoor swimming pool in the world. It burned down in 1966, and what's left is what you're walking on. Then go across the street and up to Sutro Heights, which was Adolph Sutro's yard.")
a('b','Batteries to Bluffs','Batteries to Bluffs','Presidio','loop','','470 stairs, both ways','37.80401,-122.4767',
 fl(A_['b2b'][0],'',"A tall rock on Marshall's Beach with the Golden Gate Bridge behind it"),
 "There are 470 stairs. They go down past some old gun batteries to Marshall's Beach, which has about the best view of the bridge there is, and which you can't get to any other way. Some of the people down there won't have clothes on. They were here first. No dogs on this one.")
a('b','The Ridge Trail through the Presidio','Ridge Trail','Presidio','one','','Through the trees to the bridge','Arguello Blvd & W Pacific Ave, San Francisco, CA 94129',
 fl(A_['ridge'][2],'"Spire."',"Andy Goldsworthy's Spire, a tall point of tree trunks, in the Presidio"),
 "From the Arguello Gate to the bridge, through the trees. You go by Andy Goldsworthy's \"Spire,\" which is 100 feet tall and made of cypress trunks, and then the national cemetery, and then you come out on top of the ocean.")
a('b','The Ecology Trail','Ecology Trail','Presidio','loop','','Redwoods, in an hour','Arguello Blvd & W Pacific Ave, San Francisco, CA 94129',
 fl(A_['ecology'][1],'','Sun through the trees along the Ecology Trail in the Presidio'),
 "For when you have an hour and you need to be near some trees. It goes down through redwoods to the edge of the Main Post and back up to Inspiration Point, which is a lot to call a parking lot, but the view's good. They're thinning out the old eucalyptus around here, so there may be a detour.")
a('b','Lobos Creek Valley','Lobos Creek','Presidio','1-mile loop','','Sand dunes and lizards','Lincoln Blvd & Bowley St, San Francisco, CA 94129',
 fl(A_['lobos'][0],'There\'s a lizard in this one.','A small lizard on the edge of the Lobos Creek boardwalk'),
 "A boardwalk through the sand dunes, which is what a lot of the west side looked like before there was a west side. They brought this bit back in the '90s. The creek next to it is where the Presidio gets its drinking water.")
a('b','Blue Heron Lake and Strawberry Hill','Blue Heron Lake','Golden Gate Park','all','','You may know it as Stow Lake','Blue Heron Lake Boathouse, San Francisco, CA 94118',
 fl(A_['heron'][4],'','The stone bridge to Strawberry Hill beside a dirt path'),
 "You may know it as Stow Lake. They changed the name in 2024. Go around it once, and then over the bridge and up the hill in the middle, which has a waterfall that somebody paid for.")
a('b','Fort Funston','Fort Funston','Lake Merced','2-mile loop','','Dogs and hang gliders','Fort Funston, San Francisco, CA 94132',
 fl(A_['funston'][0],'','A sandy trail down the green bluffs at Fort Funston'),
 "You'll be the only person here without a dog. On a windy day, the hang gliders come off the cliff right next to you. There used to be missiles under the parking lot. Keep the dog away from the edge, because the bluffs crumble.")
a('b','Lake Merced','Lake Merced','Lake Merced','loop','','It\'s mostly joggers now','Lake Merced Blvd & Sunset Blvd, San Francisco, CA 94132',
 fl(B_['merced'][7],'','People fishing off a wooden pier on Lake Merced'),
 "In 1859, David Terry, who'd been running the California Supreme Court, shot a U.S. senator in a duel here. It's mostly joggers now. The path goes all the way around and you can't get lost, unless you're not watching where you're going, in which case you'll be in Daly City.")
a('b','Stern Grove to Pine Lake','Stern Grove','Parkside','rt','','There\'s a lake back there','19th Ave & Sloat Blvd, San Francisco, CA 94132',
 fl(B_['stern'][0],'','Ivy and orange flowers under the trees by Pine Lake'),
 "Go in at 19th Avenue, past the meadow where they do the concerts, and keep going until there's a lake. The city only has three natural ones, and this is the one nobody at the concerts knows about.")
a('b','Mount Davidson','Mount Davidson','West of Twin Peaks','loop','','The top of San Francisco','37.73657,-122.45377',
 fl(B_['davidson'][1],'','The concrete cross at the end of a path through the trees on Mount Davidson'),
 "This is the top of San Francisco, at 928 feet. It has a 103-foot concrete cross on it and a forest that spends a lot of its time inside a cloud. In \"Dirty Harry,\" Harry has a very bad night up here.")
a('b','Bernal Hill','Bernal Hill','Bernal Heights','loop','','All of downtown, and everybody\'s dog','Folsom St & Bernal Heights Blvd, San Francisco, CA 94110',
 fl(B_['bernal'][4],'','Dirt trails across the green top of Bernal Hill'),
 "You get all of downtown, all of the Mission and everybody's dog. The road around the top doesn't have cars on it, so this is also the one to do with a stroller.")
a('b','Bayview Hill','Bayview Hill','Bayview','1 mile round trip','','You\'ll have it to yourself','37.71557,-122.39175',
 fl(B_['bayview'][1],'','A paved path up to the trees at the top of Bayview Hill'),
 "An old road goes up to the top, and you'll probably have it to yourself. You can see the whole bay from here, and also the place where Candlestick Park used to be, if you need a minute with that.")
a('b','The Filbert and Greenwich steps','Telegraph Hill','Telegraph Hill','Half a mile','','Up through other people\'s gardens','Filbert St & Sansome St, San Francisco, CA 94111',
 fl(B_['tele'][0],'','Wooden steps climbing through the trees on Telegraph Hill'),
 "Up the Filbert Steps, about 400 of them, through other people's gardens, to Coit Tower, and then down the Greenwich Steps. It's half a mile, and it feels like you moved a couch. Some of the time, parrots will be yelling at you.")
a('c','Golden Gate Heights','Golden Gate Heights','Inner Sunset','rt','','Tiled steps, twice','16th Ave & Kirkham St, San Francisco, CA 94122',
 fl(B_['ggh'][0],'','A long wooden staircase up the hill to Grand View Park'),
 "Up the Hidden Garden Steps, and then up the 16th Avenue Tiled Steps, which is 163 more, and then up again to Grand View Park. It's a big rock with cypress trees on it. The top is 666 feet, if that means anything to you.")
a('c','Mount Sutro','Mount Sutro','Cole Valley','all','','A forest by the N Judah','37.76131,-122.45203',
 fl(C_['sutromt'][12],'','A dirt trail coming out of the Sutro Forest near Stanyan Street'),
 "Somebody planted a forest of eucalyptus up here in the 1800s, and then the fog moved into it. It's a few blocks from the N Judah, and once you're in it you can't tell. Go in at Stanyan Street, up to the meadow at the top, and back down.")
a('c','Buena Vista, Corona Heights and Tank Hill','Three hills','Haight to Cole Valley','one','','Three hills, one walk','Haight St & Lyon St, San Francisco, CA 94117',
 fl(B_['three'][4],'Corona Heights.','A wooden fence and dry grass at the top of Corona Heights'),
 "Buena Vista is the oldest park in the city, and its gutters are made of broken headstones. Corona Heights used to have a brick factory on it. Tank Hill has the best view of the three and the fewest people. Do them all at once and finish on Cole Street, where there's food.")
a('c','Glen Canyon to Twin Peaks','Creeks to Peaks','Glen Park','one','','From the creek to the top','Glen Canyon Recreation Center, 70 Elk St, San Francisco, CA 94131',
 fl(B_['creeks'][4],'','A big outcrop of rock in Glen Canyon Park'),
 "The city calls it Creeks to Peaks. It starts in a canyon with a real creek and owls, and it ends on top of everything. The first dynamite factory in America was in this canyon, and after that, somebody put in a little zoo with bears and elephants. It's quieter now.")
a('c','Billy Goat Hill to Glen Park','Billy Goat Hill','Glen Park','2 miles one way','','There may be a swing','30th St & Laidley St, San Francisco, CA 94131',
 fl(B_['billy'][7],'','A big eucalyptus tree on the dry grass of Billy Goat Hill'),
 "There's a rope swing at the top of Billy Goat Hill, except when there isn't. After that you go over Gold Mine Hill, which has a better view and no line, and come out by the Glen Park BART.")
a('c',"The Philosopher's Way","Philosopher's Way",'McLaren Park','loop','','14 things to think about','Mansell St & John F Shelley Dr, San Francisco, CA 94134',
 fl(B_['phil'][2],'','The bright blue water tower above the trees in McLaren Park'),
 "It goes all the way around McLaren Park, and there are 14 stone markers on it that are supposed to make you think. If nothing comes to you, there's also a very blue water tower.")
a('c','Yerba Buena Island','Yerba Buena Island','The middle of the bay','rt','','The one the bridge goes through','Treasure Island Ferry Terminal, San Francisco, CA 94130',
 fl(C_['ybi'][4],'','Yerba Buena Island and part of the Bay Bridge from the water'),
 "Take the ferry to Treasure Island and walk up the island next door, the one the bridge goes through. There's a park at the top now, with a 69-foot metal needle by Hiroshi Sugimoto that gets thinner and thinner on the way up. This all used to be called Goat Island.")
a('c','The Crosstown Trail','Crosstown Trail','Candlestick Point to Lands End','one','','All of it at once','Candlestick Point State Recreation Area, San Francisco, CA 94124',
 fl(B_['cross'][0],'','A view over the Sunset and the ocean from the Crosstown Trail'),
 "All of it at once. It starts at Candlestick Point and ends at Lands End, and in between are gardens and canyons and a lot of streets you've never been on. It comes in five sections, so nobody has to know you took five weekends.")
S={'a':('Basically flat',[]),'b':('Some hill',[]),'c':('Your calves will know',[])}; secs=[]; spots=[]; lines={}
for cat,name,key,line,card,go,photo,text in A:
    h=S[cat][0]
    if not secs or secs[-1]['h2']!=h: secs.append({'h2':h,'items':[]})
    secs[-1]['items'].append({'name':name,'line':line,'photo':photo,'text':text}); b=line.split(' · '); st=R[key]['start']; spots.append([cat,name,st[0],st[1],' · '.join(b[1:]),card,'',go]); lines[name]=R[key]['enc']
GLOOM='https://www.thebolditalic.com/5-gloomy-hikes-to-take-in-san-francisco/'
story=dict(title='28 Hikes You Can Take Without Leaving San Francisco',slug='hikes-in-san-francisco-map',imgprefix='San Francisco hike',
 excerpt="From half a mile to 16 and a half, with how far up you'll be going.",metatitle='28 Hikes in San Francisco: a Map With Miles and Climbs',
 meta="A map of 28 hikes inside San Francisco, from Lands End to the Crosstown Trail, with the route, the miles, how far up you'll go and where to start.",
 tags=['Outdoors','San Francisco','Hiking','Things to Do','Homepage Story','Maps','#read-next'],
 hero=fl(B_['bernal'][2],'Bernal Hill.','People walk the dirt trails over a green hill in Bernal Heights Park'),
 intro=["You can go hiking in San Francisco without leaving San Francisco. There are woods here, and cliffs, and an island, and most of it is a bus ride away from wherever you're sitting.",
  "Here are 28 of them, with the miles and how far up you'll be going. We measured both, the miles off the trail map and the climbing off a government laser survey of the ground, so if a sign tells you something different, you can decide who to believe.",
  'The lines on the map are the actual routes, and the numbers are where you start. The coast moves around in the winter, so check <a href="https://www.nps.gov/goga/planyourvisit/conditions.htm">the national park\'s alerts</a> before you go out there.'],
 map=dict(title='The Hiking Map',cats=CATS,spots=spots,lines=lines,note="Tap a line or a number to see the whole hike. Trails are from OpenStreetMap. The climbing is from the U.S. Geological Survey's 2023 survey of San Francisco."),
 sections=secs,
 outro=[{'h2':'And one we left off','text':[f"A little sliver of Angel Island is in San Francisco too. You'd have to take a ferry out of town to get back into town, so we're not counting it. If you'd like your hike to match your mood, we also have <a href=\"{GLOOM}\">five gloomy ones</a>."]}])
if __name__=='__main__':
    print(len(A),kit.lint(story))
    for x in A: print(x[1],'|',x[3])
