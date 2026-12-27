# Finding places, facts and photos for a batch of maps

Used for the 61 maps of December 27, 2026 (28 San Francisco, 33 Los Angeles). These sit beside `business/` and `la/`, and they
were written to run from `/home/claude/work/build/next40`, so change the folder names at the top of a script before you use it
somewhere else. None of them publishes, emails or messages anybody.

- `q.py`: search a saved copy of the open map for places by kind, name and street. `op.py`: ask OpenStreetMap directly.
- `pl.py`: short lines out of a saved places search (hours, address, bits of reviews that match a word).
- `facts.py` and `say.py`: the telling sentences from a business's own site ("since 1952", who started it).
- `fx.py`: exact text swaps in a story script, then a rebuild. It refuses a swap that doesn't match exactly once.
- `proof.py`: reads the finished copy for unknown words, doubled words, broken tags and phrases used too often.
- `linkcheck.py`: opens every link in the drafts. A 403 can just mean the site doesn't like machines.
- `said.py`: one line per place with what its own site and Instagram say about a word ("Christmas", "Sunday", "drag").
- `links.py`: opens a business's pages in Chrome and lists the emails, Instagram links and contact pages they really show.
- `reg.py`: who the city says does business at a San Francisco address now.
- `sun/`: when a patio gets sun, from the position of the sun and the city's building heights. `yards.py` finds the open part of a lot,
  `suntill.py` prints the sunny hours. It doesn't know about trees, umbrellas or fog, and the note under the patio map says so.
- `big.py`: puts chosen photos on one sheet, big enough to judge.
- Free photos:
  - `pool.py build` makes one searchable list of every free photo already seen in saved search pages, so you don't ask Flickr or
    Wikimedia twice. `poolget.py` saves the picks.
  - `fq.py`: a gentle Flickr queue, one search a minute, read from a file you can add to while it runs. Flickr stops answering for 20
    minutes if you go faster. Short searches work best: "torrance christmas lights" found the right street, longer ones found nothing.
  - `loc.py` and `locget.py`: the Library of Congress. Leave 25 seconds between searches, and use one or two words; long searches
    come back empty. `locpick.py` saves pictures by item number. Camilo Vergara's photos there are restricted, so don't use them.
- `jacaranda/`: the Los Angeles jacaranda map. The counts come from the cities' own street tree lists (Los Angeles, Beverly Hills,
  Pasadena), and `inat.py` finds free photos on iNaturalist.

Things that saved time:

- Ghost's page takes about 3.8 MB in one upload, so a big story goes up in parts (`story.js` puts them together).
- When a story already exists as a draft, give `story.js` its id, or you'll get a second copy.
- Look at every photo as it will be cropped, then write the alt text. Several first drafts described something the crop had cut off.
- When there's no free photo of the exact spot, use one close by and say so in the caption ("Another set, over in Echo Park"). Don't pass it
  off as the place.
- The note under a map is plain text. A link typed there shows up as code, so put links in the intro.
- If a fact can't be settled, reword the line so it stays true or drop the place. Saul doesn't want a list of things to check.

More sites and accounts that aren't who they look like (December 2026):

- Taken over, for sale or somebody else's: wchollywood.org, megustagourmettamales.com, hollywoodathleticclub.com, heimatus.com,
  thedonuthole.net, pioneerchicken (the old site), thebirdcagesm.com, thebritbarlb.com, stacheweho.com, heartweho.com,
  mustardstripe.com, ochastamford.com, watthaiusa.org, pho79.com, phohapomona.com, pho2000.com, vietnam-restaurant.com,
  lipolounge.com, 500clubsf.com, horseshoetavern-sf.com, maunaloa.com, uptownnightclub.com, cinchsf.com, jacksoncourt.com,
  saycheesesf.com, goldcanesf.com, edithspie.com, castlenews.com.
- Instagram names that belong to another city or another business: themagiccastle, rivieracountryclub, belaircountryclub, lalsrm,
  anko.la, cafe.86, manilasunset, los5puntos, tamaleman, lupitastamales, hankschicken, habaneromexicangrill, jimsburgers,
  ricksdrivein, onearchives, dan_sung_sa (Oakland), sapp.coffee.
- desertfivespotla.com opens on the New York bar. Use its /la page.
- More that are taken over, for sale or somebody else's: marigoldproject.org, alfredosbeachclub.com, fabhotdogs.com, ave26nightmarket.com,
  muralconservancy.org, chinatownsummernights.com, grandoly.com, villasatanaheimhills.com, sanmarinotennis.org. Instagram: thesmell, americatropical.
- kimtarrestaurant.com's first picture is stock, and so is the jellyfish on the Aquarium of the Bay's site.
