The parrots on the Frock Flock page, thebolditalic.com/frock-flock/ (Saul, Jan. 1, 2027). The finished files are in the theme, `assets/tbi/fw/`, with
copies in `ghost/theme-rounds/round127-frock-flock/`.

- `flock.py` draws the birds on the pearls: `flock-2.svg` and `flock-m.svg` (phones), and the feet that go over the pearls, `claws-2.svg` and `claws-m.svg`. Every
  bird is one line in it: the pose, which way it looks, how far from the middle of the page, flipped or not. It uses `parrots.py` and `parrots_page.py` one
  folder up, so run it with `PYTHONPATH=..`.
- `pearls2.py` (with `pearls_src.py`, the first version) makes the strand with nothing behind it, `pearls.webp`, so tails can hang between the pearls and the page.
- `logo.py` puts a bird on the l of Italic: `logo-flock.webp`. The script is the horoscopes' logo, `assets/tbi/hz/logo.webp` in the theme. FROCK FLOCK is in the
  logo's own lettering: the F, R, O and C are cut from the site's logo and the L and K drawn to match, as close together as SAN FRANCISCO is. Put the site's
  logo next to the script first, as `TBI-Logo.png`: https://storage.ghost.io/c/3b/f8/3bf8c529-c75f-4ce0-92fe-8f0c4cd2f092/content/images/2025/11/TBI-Logo.png
  The picture is taller than the plain logo to make room for the bird, and the page's styles move it up by the same amount. (`logo_src.py` is the Frock Watch
  logo's, kept for the record. It used Source Sans 3, which is thinner than the real lettering.)
- `share.py` makes the picture for shared links, `tbi-frock-flock-share-2.jpg` in Ghost's files.

The paths in them are the ones from the day they were run. A changed picture that `tbi-fw.css` names needs a new file name there and in the theme:
browsers keep the old one for a year. The logo doesn't, because the page's template names it and Ghost gives it a new `?v=` by itself.
