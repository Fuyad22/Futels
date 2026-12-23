# Home page 3D scene (glass product tiles)

The Home hero (`src/components/hero-film.tsx`) plays this as a silent loop of about 10 seconds: one glass tile turns from
the Futels mark through AI, Agriculture, Education, Finance, Security and Climate (7 s), shrinks into the middle of all nine
products (3 x 3), rests there (2 s, the same frame repeated by `encode_film.py`), then closes back into the Futels mark.
Render frames 1-233; frame 234 would be frame 1 again. (Until December 2026 it was scrubbed by scrolling, with Web among
the slides and seven tiles at the end; those frames stay in `public/media/home-scroll` because the 3D ad is made from them.
The page no longer loads them.)

The product's name under the tile is text on the page, not part of the film. If you change `SLIDES`, `OPEN_END`, `STEP` or
the turning time in `home_anim.py`, change `FIRST`, `STEP` and `SHOWN` in `hero-film.tsx` and the product list in
`src/components/pages/home.tsx` too.

- `home_glass.py` — the scene pieces: glass tile, each symbol rebuilt from its icon SVG (`public/icons/products/`),
  exact icon gradients, lights and world. Also renders single stills and straight-on colour-check shots (`calib-<key>`).
- `home_anim.py` — the 233-frame loop, built from the same pieces.
- `encode_home.py` — PNG frames to WebP: `public/media/home-scroll/d` (1920x1200) and `/p` (phone crop, 936x1080).
- `encode_film.py` — PNG frames to the hero's films (sharp and light, for computers and phones) and its first and last
  pictures: `public/media/home-hero`. The page picks one film: sharp, or light under about 1.2 Mbps, or only the picture
  on 2G, with data saver or with reduced motion. Browsers that don't tell the speed (Safari, Firefox) get the sharp one.
- `measure.py` — compares rendered shape colours with the icon colours.

Colours must match the 2D icons exactly. The scene uses the Standard view transform at exposure 0, a mostly self-lit
shape material, and a measured correction (`HG_K` / `HG_R`, in sRGB) so the glass and lights don't push colours up or
down. Very dark shapes also need the thin veil of light on the glass taken off (`VEIL`). If you change the glass, lights or
materials, re-check:

```
blender -b --factory-startup --python home_glass.py -- <dir> calib-ai 50 40     # and the other keys
python measure.py <dir>                                                           # aim for every shape within ~10/255
```

Render and encode (about 45 s a frame on this CPU, so about 2.5 hours; run the same command again to go on after a stop):

```
blender -b --factory-startup --python home_anim.py -- <png_dir> 1-233 150 40
python encode_film.py <repo>/public/media/home-hero <png_dir>
python encode_home.py <png_dir> <repo>/public/media/home-scroll     # only for the ad, which needs the old timing: home_anim.py from commit 7122f74, frames 1-210
```
