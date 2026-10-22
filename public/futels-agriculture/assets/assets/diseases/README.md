# Disease guide photos

Reference photos shown in the app's disease guide (রোগ tab → a disease).

**Only add a photo if we may use it in a commercial app**: our own photos, or a
licence such as CC BY / CC BY-SA / CC0 / Apache. Record where it came
from, the licence and the author, as the repository's `data/sources.csv` does.
No photos copied from websites or papers without permission.

To add one:

1. Put the file here, named after the class: `leaf_blast_1.jpg` (keys are in
   `lib/data/diseases.dart`, the same as `ricedet/classes.py`). Keep it under
   about 200 KB (1200 px wide, JPEG quality ~80): the app must stay small.
2. In `lib/data/diseases.dart`, add it to that disease's `photos`:

   ```dart
   photos: [DiseasePhoto(asset: 'assets/diseases/leaf_blast_1.jpg', credit: 'ছবি: <author>, CC BY 4.0')],
   ```

3. Prefer a close-up of one leaf in daylight with the symptom clearly visible,
   plus one wider photo of how it looks in the field.
