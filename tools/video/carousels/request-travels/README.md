# Carousel: "What happens when you type google.com" (system design cheat sheet)

Seven slides, 1080x1350 (4:5), in the reel brand (fonts and colours of `../../*-reel/render/common.css`). A swipeable,
save-worthy companion to `../../request-travels-reel`. Educational carousels earn saves and shares and need no voice.

```
slides.html           the seven slides as HTML + inline SVG (the source of truth for the words and the pictures)
render.js             renders slides/01.png ... 07.png and audits them (80 px margins, body >= 40 px, headings >= 72 px, ~25 words)
contact_sheet.py      builds contact-sheet.png from the slides
POST.md               caption, per-slide alt text, first comment (read by ../../publish_carousel.sh)
slides/               the PNGs that get posted
contact-sheet.png     all seven side by side, for review
```

Rebuild (Node with Playwright, Python 3 with Pillow):

```sh
export NODE_PATH=$(npm root -g)
node render.js && python3 contact_sheet.py
```

Publish (dry run by default; only `--publish` posts):

```sh
../../publish_carousel.sh .             # prints the plan: slides, caption, first comment
../../publish_carousel.sh . --publish   # uploads, creates the carousel, publishes, comments, logs
```

## Facts used
- Only the reel's facts and standard networking: DNS caches (browser, OS, resolver), TCP handshake (SYN, SYN-ACK, ACK), TLS key
  agreement, HTTP request, edge server, load balancer, app, cache, database, render.
- The one measured number is the reel's: Google answered in 7 ms from Sydney, "our own test" (slide 6). No other number is used.
- `203.0.113.7` on slide 2 is a reserved documentation address, labelled "example address".
- Colour: lilac marks the part being taught, periwinkle is structure, coral appears only on the cache misses (the problem).

## Publishing notes
- `publish_carousel.sh` uploads each slide twice to R2 (`carousels/<name>/NN.png`, the original, and `NN.jpg`) and hands
  Instagram the JPEG, because the Graph API officially accepts only JPEG for carousel images. It needs ffmpeg for that.
- Nothing posts without `--publish`; the default run is a dry run with no network calls.
