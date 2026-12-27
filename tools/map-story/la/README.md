# Los Angeles maps

Used for the 20 Los Angeles maps of December 27, 2026. Everything in `../business/README.md` still applies. This folder adds what
only Los Angeles needs. The scripts look for their data in `/home/claude/work/build/la`; change the paths if you work somewhere else.

- **`lakit.py`** builds the story. It is `nkit` with the Los Angeles tags (`Los Angeles` first, `#la`, never "Homepage Story"), a
  house note that says Los Angeles first, `at("Name","street")` for a pin, and a check that moves a pin when the Census address
  finder disagrees.
- **Is it open, and where?** `pull.py` saves Los Angeles County's restaurant list with inspection dates, and `la.py "Name|street"`
  looks in it. Pasadena, Long Beach and Vernon have their own health departments and aren't in it. `ov/` saves the Overture list
  of every business, and `ov.py` looks in that. `closed.py <story>` checks a list against the 2025 and 2026 closing round-ups.
  `alive.py` (in `../business`) says how old each place's newest Instagram post is.
- **Pins.** The county's coordinates are sometimes miles off. The Census finder is wrong for Zoo Drive in Griffith Park and for
  6661 W. Imperial Highway. So run `pincheck.py <story>` as well, which compares every pin with the Overture list.
- **Strip malls.** `lot.py "123|Main St|City"` says who else is at an address, and `near.py` says who is next door.
- **Prices.** `pricescan.py "Name|street"` finds which pages of a restaurant's own site show prices. `lunch.py <zip>` does it for a
  whole zip code.
- **Zip codes.** `zips_get.py` gets the Census incomes and `shapes_la.py` the outlines.
- **Photos.** `../business/branchcheck.py <story>` lists photos whose file name points to another city. Four had the wrong branch
  the first time: a New York bar, a Seattle sushi counter, and two more.
