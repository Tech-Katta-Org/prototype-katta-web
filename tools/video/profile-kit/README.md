# Instagram profile kit (@tech.katta.cc)

Upload these from a phone: save the PNGs to the camera roll, then set them in Instagram.

- `avatar.png` (1080x1080): profile picture. The K logo tile sits inside the central 70% so Instagram's circle crop and the ~110 px display keep it readable.
- `avatar-preview-110.png`: the avatar as Instagram shows it (110 px circle). A check only; do not upload it.
- `highlight-reels.png`, `highlight-news.png`, `highlight-interview.png` (1080x1920): story-highlight covers. Add each as a cover from "Edit cover" > gallery; the icon is in the middle 600 px circle that Instagram shows.
- `BIO.md`: three bio options, the name field, the link, the category and the reels to pin.
- `render.js`: rebuilds every PNG with headless Chromium (`NODE_PATH=$(npm root -g) node render.js`). Colours and the font come from the reel renderer (`../data-modelling-reel/render/`), so the kit matches the reels.
