# Finding places, facts and photos for a batch of maps

Used for the 40 maps of December 27, 2026 (20 San Francisco, 20 Los Angeles). These sit beside `business/` and `la/`, and they
were written to run from `/home/claude/work/build/next40`, so change the folder names at the top of a script before you use it
somewhere else. None of them publishes, emails or messages anybody.

- `q.py`: search a saved copy of the open map for places by kind, name and street. `op.py`: ask OpenStreetMap directly.
- `pl.py`: short lines out of a saved places search (hours, address, bits of reviews that match a word).
- `facts.py` and `say.py`: the telling sentences from a business's own site ("since 1952", who started it).
- `fx.py`: exact text swaps in a story script, then a rebuild. It refuses a swap that doesn't match exactly once.
- `proof.py`: reads the finished copy for unknown words, doubled words, broken tags and phrases used too often.
- `linkcheck.py`: opens every link in the drafts. A 403 can just mean the site doesn't like machines.
- Free photos:
  - `pool.py build` makes one searchable list of every free photo already seen in saved search pages, so you don't ask Flickr or
    Wikimedia twice. `poolget.py` saves the picks.
  - `fq.py`: a gentle Flickr queue, one search a minute. Flickr stops answering for 20 minutes if you go faster.
  - `loc.py` and `locget.py`: the Library of Congress. Leave 25 seconds between searches.
- `jacaranda/`: the Los Angeles jacaranda map. The counts come from the cities' own street tree lists (Los Angeles, Beverly Hills,
  Pasadena), and `inat.py` finds free photos on iNaturalist.

Things that saved time:

- Ghost's page takes about 3.8 MB in one upload, so a big story goes up in parts (`story.js` puts them together).
- When a story already exists as a draft, give `story.js` its id, or you'll get a second copy.
- Look at every photo as it will be cropped, then write the alt text. Several first drafts described something the crop had cut off.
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
