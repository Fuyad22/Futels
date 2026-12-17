# Futels Shield scroll scene

The glass-shield animation on the Futels Shield page (`ScrollFrames` in `src/components/scroll-frames.tsx`).

1. Render the 120 frames with Blender 4.2 (about 35 s a frame on the laptop's CPU):
   `blender -b --factory-startup --python shield_anim.py -- <png_dir> CYCLES 1-120 100 48`
   Test a few frames at half size first: `... -- <png_dir> CYCLES 1,58,120 50 48`
2. Turn them into the site's WebP frames (needs Pillow):
   `python encode.py <png_dir> public/media/shield-scroll`
   Computers get all 120 frames at 1440x900; phones get 60 portrait crops at 800x1000.
   The background becomes a flat #f6f6f6, which is the band colour in marketing-futels-shield.css.
