FILLING IN YOUR WEBSITE

1. TEXT for Career, Journal and Training: open index.html, press Ctrl+F and search for
     FILL-COMPANY   FILL-RESEARCH   FILL-EDUCATION   FILL-JOURNAL   FILL-TRAINING
     FILL-CAREER-INTRO   FILL-PROJECTS-INTRO   FILL-HOBBY-INTRO
   Under each one there is an example to copy. Paste your copy BELOW the line that
   contains only -->   (text above that line stays hidden).
   Empty sections show "Coming soon" until you write something.

2. PICTURES, one for each section: save them with these names in The_Globe_Media
     career.jpg   projects.jpg   journal.jpg   training.jpg   hobby.jpg

3. BANNER VIDEO: save it as The_Globe_Media/banner.mp4 (H.264, 16:9, best under 10 MB).
   Until then the sign shows your name.

4. SOUNDS: put the files in The_Globe_Media/sounds and write their paths in sound.js.
   Lines left empty use a built-in sound. One project can have its own: add
     sound: './The_Globe_Media/sounds/chess.mp3',   to its block in content.js

5. PROJECTS AND HOBBIES are in content.js: text, date, purpose, subject, link and picture.

TRY IT ON YOUR COMPUTER
Open a terminal in this folder, run   python -m http.server   and open http://localhost:8000
(double-clicking index.html does not work with 3D files).

PUTTING IT ONLINE
Keep a backup, then copy everything here over your site folder. The old main.js and mesh.glb
are no longer used. Edit the model in Blender with globe-for-blender.glb, not globe.glb.
