# Maps whose photos come from the businesses

Used for the 20 San Francisco maps of December 26, 2026 (burgers, tacos, croissants and the rest). Saul's rule: a draft may use
photos from a business's own website or Instagram, and **he asks permission before anything goes live**. Nothing here publishes,
emails or messages anybody.

Work in a copy of this folder, with `kit.py`, `photos.py` and `story.js` one level up. Make `lists`, `cand`, `cache`, `sheets`,
`stories` and `up` inside it first.

1. **City records:** `python3 pull2.py` and `python3 osmpull.py` save restaurant inspections, business registrations and the open
   map. Then `python3 look.py "Name"` says whether a place is still open and where.
2. **The list:** `lists/<story>.txt`, one place a line: `key|Name|website website|instagram handle handle`.
3. **Photos:** `sh chain.sh <story>` collects from the websites and Instagram. `python3 free.py <story> "key|search|search"` adds
   free ones from Flickr. `python3 csheet.py <story> 6` lays them out to look at. Look at every one before using it.
4. **Facts:** `vist.py` and `rd.py` read a page, `visd.py` reads menus drawn by script, `caps.py` reads recent Instagram captions.
5. **The story:** copy `../examples/cake.py` to `stories/`, then `PYTHONPATH=. python3 stories/<story>.py`. It runs the banned-phrase
   check, makes a sheet of the photos as they'll be cropped, and packs the draft into `up/`.
6. **Check the photos:** `srccheck.py <story>` (stock pictures, sites that aren't the business's), `ocr.py <story>` (words in the
   picture) and `marks.py` (a photographer's name along the edge).
7. **Save it:** load the pack into a signed-in Ghost tab with `../story.js`. It saves a draft under The Bold Italic.
8. **Look at it:** `node ../draftcheck.js <preview id> <name>` opens it on a phone and a computer.
9. **Who to ask:** `contacts.py` finds the email, contact page and Instagram on each business's own site, and `permsheet.py` writes
   one row for each business. That goes in the "Photo permissions" tab of the "2027 map ideas" sheet. Keep the contacts there,
   not in this repo.

What went wrong the first time, so you can skip it:

- Some sites that look official aren't. schuberts-bakery.com is a gambling page now (the bakery is schubertsbakery.com).
  swanoysterdepot.net and .us aren't Swan's. loveski.com is a ski site (the deli is loveskideli.com). CoCo Bang's and the Hidden Garden
  Steps' old sites were taken over.
- Instagram handles that sound right but belong to somebody else: miettecakes, stellapastry, easternbakery, lareynabakery,
  lamexicanabakery, arizmendivalencia, midnitebagel, schloks, andersenbakery, tartinebread, automat.sf.
- Restaurants' sites carry stock pictures: Udupi Palace's dosa and Bangkok House's soup were both stock.
- A picture on a business's site can still belong to the photographer. One of Bird & Beckett's says "Angela Bennett 2015" in the
  corner, so it was swapped out.
- The write-up has to make sense without the card's short line, because the list on the page doesn't show that line.
