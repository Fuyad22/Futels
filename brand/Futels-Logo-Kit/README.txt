FUTELS LOGO KIT
Futels = Future Intelligence Tools

The mark: three rounded blocks, one per brand colour, that snap together into an F.
Each block is a tool; together they make the company.


FOLDERS
-------
svg/         Vector files. Best for websites, print, signage, Figma, Canva, Illustrator.
             They scale to any size without blurring. The lettering is converted to
             shapes, so no font needs to be installed.
png/         High-resolution images with transparent backgrounds (Word, PowerPoint,
             social media, email signatures).
watermark/   White logos for placing over dark hero photos and videos.
app-icons/   Website favicon, app-store and phone home-screen icons.


WHICH FILE TO USE
-----------------
futels-logo                    Main logo, colour mark + black name (light backgrounds)
futels-logo-white              Colour mark + WHITE name (dark backgrounds)
futels-logo-black              One colour, black (stamps, fax, single-colour print)
futels-logo-mono-white         One colour, white (on photos or coloured backgrounds)
futels-logo-stacked(-white)    Mark above the name, for square spaces
futels-logo-stacked-mono-white Stacked, all white
futels-wordmark(-white)        The name only, without the mark
futels-mark / -black / -white  The F symbol alone
futels-social-avatar-1000      Profile picture (Facebook, LinkedIn, WhatsApp, X, GitHub).
                               Safe for circular crops.


HERO WATERMARKS (watermark/)
----------------------------
futels-watermark-white-text        Colour mark + white name, full strength. Use it as a
                                   visible logo in a corner of a dark hero image.
futels-watermark-all-white         Entirely white, full strength. Set the opacity yourself
                                   (10-20% is a typical watermark).
futels-watermark-all-white-15      Entirely white, already faded to 15%. Drop it straight
                                   onto a dark photo.
futels-watermark-mark-white(-15)   Just the white F, full strength or faded to 15%, for a
                                   large background watermark.

Tip for websites: use the SVG and set the strength in CSS, e.g.
  <img src="futels-watermark-all-white.svg" style="opacity:.15" alt="">
Watermarks are for dark images. On light images, use futels-logo-black with low opacity.


BRAND COLOURS
-------------
Brass       #C97A22   RGB 201 122 34    (the stem)
Vermilion   #E1512B   RGB 225 81 43     (the top bar)
Sage        #5C7C6E   RGB 92 124 110    (the middle bar)
Ink         #121212   RGB 18 18 18      (text, dark backgrounds)
White       #FFFFFF


TYPE
----
Logo name:  Google Sans Flex, weight 680 (outlined in these files)
Website:    Google Sans Flex (headings), Google Sans (body), Google Sans Code (code)
All are free from fonts.google.com.


SIMPLE RULES
------------
- Leave space around the logo, at least the height of the sage block on every side.
- Smallest sizes: the full logo at least 80 px (or 20 mm) wide; the mark alone works
  down to 16 px.
- Don't stretch, squash, rotate or re-colour the blocks, and don't change their order.
- Don't add shadows, outlines or gradients.


REBUILDING THE KIT
------------------
The scripts in brand/scripts/ regenerate every file from brand/source/ (the font):
  python brand/scripts/build_logo_kit.py
  node brand/scripts/render_pngs.mjs        (headless Chrome on port 9333)
