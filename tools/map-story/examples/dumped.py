# Kept as a pattern for new map stories. The .json files it opens are lists of photos that photos.py found (each one has full, w, h, by, page, lic);
# they are not kept here. Saul edits the drafts in Ghost, so Ghost has the real version of this story.
import json,sys; sys.path.insert(0,'/home/claude/work/stories'); sys.path.insert(0,'/home/claude/work/build'); import kit
B='/home/claude/work/build/dump/'; J=json.load(open(B+'ph.json')); K=json.load(open(B+'ph2.json'))
def fl(x,cap,alt): return dict(src=x['full'],w=x['w'],h=x['h'],alt=alt,cap=cap,by=x['by'].split(' - 12M')[0].strip(),page=x['page'],lic=x['lic'])
CATS=[['a','Say yes','#2F7F79'],['b','Suggest somewhere else','#8C2F39']]
A=[]
def a(sec,cat,name,ll,line,go,photo,*text): A.append((sec,cat,name,ll,line,go,photo,list(text)))
LAST='https://www.thebolditalic.com/the-best-places-to-have-a-dramatic-public-breakup-in-sf/'; CRY='https://www.thebolditalic.com/tell-us-where-you-ve-cried-publicly-in-sf-the-bold-italic-san-francisco/'
s='Say yes'
a(s,'a','Pier 39',(37.81064,-122.41158),"Fisherman's Wharf · Way out: the F · Afterward: soup in a loaf of bread",'Pier 39, San Francisco, CA 94133',
 fl(J['pier39'][7],'Your audience.','Dozens of sea lions sprawl on the docks at Pier 39'),
 "You were never going to come back here anyway, which is what makes it perfect. Nobody you know will see you, the sea lions will cover up most of the speech, and for the rest of your life, the one place in San Francisco that's ruined for you is Pier 39.")
a(s,'a','Twin Peaks',(37.75493,-122.44664),'Twin Peaks · Way out: down · Afterward: a blanket','Christmas Tree Point, San Francisco, CA 94131',
 fl(J['twinpeaks'][1],'','Downtown San Francisco glows pink at dusk, seen from Twin Peaks'),
 "The whole city is laid out in front of you, so you can start picking which neighborhoods you're going to avoid. It's also windy enough up there that everybody's eyes are watering.")
a(s,'a','Ocean Beach',(37.7603,-122.5109),'Outer Sunset · Way out: the N, from the end of the line · Afterward: a very long shower','Ocean Beach, Judah St & Great Hwy, San Francisco, CA 94122',
 fl(J['oceanbeach'][6],'','A gray, foggy Ocean Beach with a few small figures at the waterline'),
 "The wind will take every third word, and you can decide those were the nice ones. Nobody looks at anybody out here. A person in a hoodie staring at the water is either checking the surf or going through it, and it's rude to ask which.")
a(s,'a','The international terminal at SFO',(37.61568,-122.38905),'SFO · Way out: BART, or Lisbon · Afterward: Lisbon','SFO International Terminal, San Francisco, CA 94128',
 fl(J['sfo'][6],'Departures.','The tall, bright departures hall of the international terminal at SFO'),
 "Half the people at the departures curb are crying already. You won't stand out at all. And if it goes really badly, you're at an airport.")
a(s,'a','The Caltrain station',(37.7767,-122.3947),'Mission Bay · Way out: San Jose · Afterward: a gyro','700 4th St, San Francisco, CA 94107',
 fl(J['caltrain'][2],'','Two old Caltrain cars side by side, facing the same way and not touching'),
 f'Trains leave on a schedule, which gives the conversation an ending. The new ones are electric, so nobody has to shout. There\'s precedent, too. A reader once told us about sitting on a bench here and <a href="{CRY}">crying into a gyro</a> over a guy.')
a(s,'a','The labyrinth at Grace Cathedral',(37.79213,-122.41283),"Nob Hill · Way out: there's only one · Afterward: the Tonga Room, a block away",'1100 California St, San Francisco, CA 94108',
 fl(J['labyrinth'][5],'The outdoor one.','A stone labyrinth set in the plaza outside Grace Cathedral'),
 "It looks like a maze, and it isn't. There's one path in and the same path out, and you can't get lost, which is more of a plan than anybody else is about to offer you. Walk it by yourself after they've gone.")
a(s,'a','The Tonga Room',(37.79218,-122.41067),'Nob Hill · Way out: through the Fairmont, with your chin up · Afterward: something with an umbrella in it','950 Mason St, San Francisco, CA 94108',
 fl(J['tonga'][1],'Mid-storm.','Rain falls on the indoor lagoon at the Tonga Room under warm orange light'),
 "It rains in here. Every so often there's thunder, and a storm comes down over what used to be the hotel swimming pool, and nobody is going to notice one more wet face. Some nights there's a band on a little boat in the middle of it, and they've seen worse.")
a(s,'a',"Specs'",(37.79766,-122.406),'North Beach · Way out: an alley · Afterward: the cheese and crackers','12 William Saroyan Pl, San Francisco, CA 94133',
 fl(J['specs'][0],'','The brick front of Specs with a chalkboard and potted plants in an alley'),
 "There has never been a night when the person getting dumped was the saddest person in Specs'. Order the cheese and crackers and talk to whoever is on your left.")
a(s,'a','Zeitgeist',(37.77002,-122.42222),'Mission · Way out: Valencia Street · Afterward: the rest of the pitcher','199 Valencia St, San Francisco, CA 94103',
 fl(J['zeitgeist'][0],'House rules.','Two orange street signs on a fence read No Cyclists and Absolutely No Cyclists'),
 "Long tables, big pitchers and strangers. By the second time you tell the story, somebody at the other end will have a cousin with a room for rent. The Tamale Lady would have known exactly what to say, and we miss her.")
a(s,'a','Musée Mécanique',(37.80925,-122.41579),"Fisherman's Wharf · Way out: past the photo booth. Keep walking · Afterward: a pocketful of quarters",'Musée Mécanique, Pier 45, San Francisco, CA 94133',
 fl(J['musee'][0],'Laffing Sal.','Laffing Sal, a grinning mechanical woman with red curls, in a glass case'),
 "Laffing Sal is six feet tall, lives in a glass case and laughs like that at everybody. Somebody was going to. It's better to get it over with.")
a(s,'a','The Buena Vista',(37.80647,-122.42066),"Fisherman's Wharf · Way out: the cable car, right outside · Afterward: another one",'2765 Hyde St, San Francisco, CA 94109',
 fl(J['buenavista'][1],"See? Everybody's having a hard day.",'A line of tourists on Segways rolls past the Buena Vista'),
 "They've been pouring Irish coffees here since 1952, a whole row of them at a time, and nobody behind that bar has a second to ask how you're holding up. It's whiskey and caffeine, so you can be sad and still get home.")
a(s,'a','The Roxie',(37.76462,-122.42241),'Mission · Way out: 16th Street BART · Afterward: a burrito','3117 16th St, San Francisco, CA 94103',
 fl(J['roxie'][0],'','The marquee of the Roxie Theater on 16th Street'),
 "Make them do it before the movie. Then you get two hours in the dark with a box of candy, and when the lights come up, everybody else is a wreck too, because it's the Roxie.")
a(s,'a','The bison paddock',(37.76971,-122.49812),'Golden Gate Park · Way out: Fulton Street · Afterward: lie down in a field','Bison Paddock, John F Kennedy Dr, San Francisco, CA 94121',
 fl(J['bison'][1],'','Three bison stand together at the fence in Golden Gate Park'),
 "There have been bison standing around in this park since the 1890s. They've seen everything and they don't care. Try to leave with some of that.")
a(s,'a','The Seward Street slides',(37.75778,-122.43991),'Eureka Valley · Way out: down, on cardboard · Afterward: the Castro','70 Corwin St, San Francisco, CA 94114',
 fl(J['slides'][0],'Your exit.','Two long concrete slides curve down through the trees at Seward Mini Park'),
 "There isn't a cleaner exit in San Francisco. Say what you have to say, sit down on a piece of cardboard and go. The slides close at 5 p.m., so don't let them drag it out.")
s='Suggest somewhere else'
a(s,'b','Alcatraz',(37.8267,-122.423),'The bay · Way out: the same boat','Alcatraz City Cruises, Pier 33, San Francisco, CA 94111',
 fl(J['alcatraz'][1],'Look how many people.','A white tour ferry crowded with passengers crosses the bay'),
 "You'll have an entire prison to talk it through in, and then the two of you will get on the same boat back.")
a(s,'b','A rowboat on Blue Heron Lake',(37.77061,-122.47711),'Golden Gate Park · Way out: rowing','50 Blue Heron Lake Dr, San Francisco, CA 94118',
 fl(J['rowboat'][1],'','People row small boats across a dark green lake in Golden Gate Park'),
 "One of you has the oars. If you still call it Stow Lake, though, it's worth knowing that the lake found out some things about Stow, dropped him and got a new name in 2024. So it can be done.")
WO=(37.80849,-122.44021)
a(s,'b','The Wave Organ',WO,'Marina · Way out: one jetty, together','Wave Organ, Yacht Rd, San Francisco, CA 94123',
 fl(J['waveorgan'][6],'','Carved stone blocks and a pipe at the Wave Organ on the bay'),
 "It's at the far end of a jetty, so once they've said it, you both have to walk all the way back. It's also built out of pieces of an old cemetery, if you were looking for a sign.")
a(s,'b','The top of Coit Tower',(37.80238,-122.40583),'Telegraph Hill · Way out: one small elevator','1 Telegraph Hill Blvd, San Francisco, CA 94133',
 fl(J['coit'][3],'It has two settings.','A brass elevator dial painted with the words Top and 1 and 2 at Coit Tower'),
 f'We <a href="{LAST}">recommended this one</a> to the other side, for the yelling. We weren\'t thinking about the elevator, which is little and old and will have both of you in it.')
a(s,'b','A cable car',(37.7849,-122.4077),'Powell Street · Way out: the next corner','Powell St & Market St, San Francisco, CA 94102',
 fl(K['cable'][1],'','A cable car packed with standing riders heads down Powell Street'),
 "You'll be hanging on to the same pole. There will be a family from Ohio between you, and they're going to want you to take the picture.")
a(s,'b','City Hall',(37.77933,-122.41873),'Civic Center · Way out: past the brides','1 Dr Carlton B Goodlett Pl, San Francisco, CA 94102',
 fl(J['cityhall'][1],'','A bride and groom stand small beneath a marble arch in City Hall'),
 "Somebody in there is getting married in 10 minutes and still needs a witness, and they're going to ask the two of you.")
a(s,'b','The Palace of Fine Arts',(37.80292,-122.44839),'Marina · Way out: behind the photographer','3601 Lyon St, San Francisco, CA 94123',
 fl(J['palace'][5],'','The Palace of Fine Arts dome and columns reflected in its lagoon'),
 "You'll spend forever crying in the background of 11 different engagement shoots.")
a(s,'b','Dolores Park',(37.7597,-122.4269),'Mission · Way out: past two other exes','Dolores Park, San Francisco, CA 94114',
 fl(K['dolores'][14],'You know at least six of these people.','A sunny crowd covers the lawn at Dolores Park'),
 "On a sunny Saturday, everybody you've ever dated is on that hill, and so is everybody they're about to.")
a(s,'b','The penguins at the zoo',(37.73246,-122.50181),'Lakeshore · Way out: past the gift shop','San Francisco Zoo, Sloat Blvd & Great Hwy, San Francisco, CA 94132',
 fl(J['penguins'][1],'','Two Magellanic penguins on the rocks at the San Francisco Zoo, one looking away'),
 "These are Magellanic penguins. They go back to the same partner year after year. You don't need to be around that right now.")
a(s,'b','The drum bridge at the Japanese Tea Garden',(37.77017,-122.46985),'Golden Gate Park · Way out: backward, like a ladder','75 Hagiwara Tea Garden Dr, San Francisco, CA 94118',
 fl(K['bridge'][13],'','The tall wooden arch of the drum bridge over a pond in the Japanese Tea Garden'),
 "Nobody has ever stormed off a drum bridge. It's as steep as a ladder, and somebody's kid is on the way up.")
a(s,'b','IKEA',(37.78289,-122.40878),'Mid-Market · Way out: past the couch','945 Market St, San Francisco, CA 94103',
 fl(J['ikea'][0],"A different IKEA. It doesn't matter.",'Rows of tables and shelves in an IKEA showroom'),
 "You'll have to walk by the couch. You know which one.")
a(s,'b','The parking lot at Stonestown',(37.7285,-122.4772),'Stonestown · Way out: ask the car behind you','Stonestown Galleria, San Francisco, CA 94132',
 fl(K['stonestown'][1],'Two shadows, for now.','The shadows of two people beside a big sign that spells Stonestown'),
 'Never in the car, as a rule, and never here in particular. Somebody has been behind you with a turn signal on since "we need to talk," and they want to know if you\'re leaving.')
a(s,'b','The Tactile Dome at the Exploratorium',(37.8015,-122.3976),'Embarcadero · Way out: crawling, in the dark','Exploratorium, Pier 15, San Francisco, CA 94111',
 fl(J['tactile'][2],'','The front of the Exploratorium at Pier 15 with palm trees'),
 "It's pitch-black, you have to crawl, and you can't tell who you're holding on to. You've done that already. It was called dating.")
a(s,'b','The 16th Avenue Tiled Steps',(37.75626,-122.47317),'Golden Gate Heights · Way out: 163 steps','16th Ave & Moraga St, San Francisco, CA 94122',
 fl(J['tiledsteps'][3],'','Mosaic stairs covered in flowers and birds climb a hillside'),
 "It's 163 steps, and whoever did it will be about four behind you the whole way down, saying \"excuse me\" to the people taking pictures.")
secs=[]; spots=[]
for sec,cat,name,ll,line,go,photo,text in A:
    if not secs or secs[-1]['h2']!=sec: secs.append({'h2':sec,'items':[]})
    bits=line.split(' · '); secs[-1]['items'].append({'name':name,'line':line,'photo':photo,'text':text}); spots.append([cat,name,ll[0],ll[1],bits[0],bits[1],'',go])
h=J['oceanbeach'][7]
story=dict(title='Where to Get Dumped in San Francisco',slug='where-to-get-dumped-in-san-francisco',imgprefix='Where to get dumped',
 excerpt='A good spot has a quick exit and something to eat nearby. A bad one has a boat.',metatitle='Where to Get Dumped in San Francisco: a Map',
 meta="The best and worst places in San Francisco to get broken up with, on one map: 14 to say yes to, 14 to talk them out of, and how to get out of each one.",
 tags=['Dating','San Francisco','Humor',"Valentine's Day",'Homepage Story','Maps','#read-next'],
 hero=fl(h,'Ocean Beach.','One person walks alone on Ocean Beach in thick fog'),
 intro=[f'A couple of years ago we gave you <a href="{LAST}">the best places in San Francisco to have a dramatic public breakup</a>. It has occurred to us since then that every one of those had another person in it.',
  'So this one is for the other person. You can usually feel it coming. They text "can we talk" with no question mark, and for one short moment, you get to pick the place. Use it.',
  "There are two rules. Never get dumped anywhere you'd like to go back to, and always know how you're getting out. A good spot has a quick exit and something to eat nearby. A bad one has a boat."],
 map=dict(title='The Getting Dumped Map',cats=CATS,spots=spots,far=['The international terminal at SFO'],note="Good luck. We're so sorry."),
 sections=secs,
 outro=[{'h2':'And then','text':[f"When you're ready, we have a map for that too: <a href=\"{CRY}\">45 places where people around here have cried in public</a>, nine of them on a bus or a train. You're in very good company, and as far as we know, they've all stopped."]}])
if __name__=='__main__': print(len(A),kit.lint(story)); print([(it['name'],it['photo']['by'],it['photo']['lic'],it['photo']['w'],it['photo']['h']) for x in secs for it in x['items'] if it['photo']['lic'] not in kit.LICURL or it['photo']['w']<700])
