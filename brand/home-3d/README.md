# Home page 3D scene (glass product tiles)

The Home hero (`src/components/pages/home.tsx`, `ScrollFrames`) scrubs pre-rendered frames as you scroll: one glass tile
turns from the Futels mark through AI, Agriculture, Education, Finance, Web, Security and Climate, then settles into a
cluster of all seven.

- `home_glass.py` — the scene pieces: glass tile, each symbol rebuilt from its icon SVG (`public/icons/products/`),
  exact icon gradients, lights and world. Also renders single stills and straight-on colour-check shots (`calib-<key>`).
- `home_anim.py` — the 210-frame animation, built from the same pieces.
- `encode_home.py` — PNG frames to WebP: `public/media/home-scroll/d` (1920x1200) and `/p` (phone crop, 936x1080).
- `measure.py` — compares rendered shape colours with the icon colours.

Colours must match the 2D icons exactly. The scene uses the Standard view transform at exposure 0, a mostly self-lit
shape material, and a measured correction (`HG_K` / `HG_R`, in sRGB) so the glass and lights don't push colours up or
down. If you change the glass, lights or materials, re-check:

```
blender -b --factory-startup --python home_glass.py -- <dir> calib-ai 50 40     # and the other keys
python measure.py <dir>                                                           # aim for every shape within ~10/255
```

Render and encode (about 45 s a frame on this CPU, so about 2.5 hours):

```
blender -b --factory-startup --python home_anim.py -- <png_dir> 1-210 150 40
python encode_home.py <png_dir> <repo>/public/media/home-scroll
```
