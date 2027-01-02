The parrots on the Frock Flock page, thebolditalic.com/frock-flock/ (Saul, Jan. 1, 2027). The finished files are in the theme, `assets/tbi/fw/`, with
copies in `ghost/theme-rounds/round127-frock-flock/`.

- `flock.py` draws the birds on the pearls: `flock-2.svg` and `flock-m.svg` (phones), and the feet that go over the pearls, `claws-2.svg` and `claws-m.svg`. Every
  bird is one line in it: the pose, which way it looks, how far from the middle of the page, flipped or not. It uses `parrots.py` and `parrots_page.py` one
  folder up, so run it with `PYTHONPATH=..`.
- `pearls2.py` (with `pearls_src.py`, the first version) makes the strand with nothing behind it, `pearls.webp`, so tails can hang between the pearls and the page.
- `logo.py` (with `logo_src.py`) puts a bird on the l of Italic: `logo-flock.webp`, made from the horoscopes' logo, `assets/tbi/hz/logo.webp` in the theme. The
  picture is taller than the plain logo to make room for the bird, and the page's styles move it up by the same amount.
- `share.py` makes the picture for shared links, `tbi-frock-flock-share.jpg` in Ghost's files.

The paths in them are the ones from the day they were run. A changed picture needs a new file name in the theme and in `tbi-fw.css`: browsers keep the old one for a year.
