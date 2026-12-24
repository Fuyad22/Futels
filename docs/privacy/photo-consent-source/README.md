# Photo consent document — source

A draft for the lawyer: the Bangla and English consent wording for collecting
farmers' rice-leaf photos in the field pilot
(`futels-agriculture-ai/docs/narrow-brown-spot-pilot.md`). Not published.

Rebuild the PDF after editing `doc.html`:

    node render.mjs "../Futels-Agriculture-Photo-Consent.pdf"

It drives headless Chrome, so Tiro Bangla shapes correctly — LaTeX on this
machine has no Bengali font. The script prints the page count and whether the
Bangla rendered; expect 6 pages.

Keep every page under 265 mm of content or it spills onto a second sheet: the
A4 box is 210x297 mm less 15 mm margins. `doc.html` loads the fonts from
`public/futels-agriculture/assets/assets/fonts/`, which the repo already
tracks, rather than keeping a second copy here.
