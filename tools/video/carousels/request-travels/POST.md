# Instagram carousel: "What happens when you type google.com" (system design cheat sheet)

State: ready (reviewed by the main session, 2026-12-15; to post at the 09:07 IST slot)

Seven swipeable slides (1080x1350, 4:5) in `slides/01.png` to `slides/07.png`, the companion to the reel
`../../request-travels-reel` ("Google answered in 7 ms. Physics says it can't."). Source: `slides.html`; rebuild with
`render.js` and `contact_sheet.py` (see `README.md`). Publish with `../../publish_carousel.sh` (dry run by default).

## Before posting (once)
- **Link in bio:** `https://tech.katta.cc/learn/concept/request-travels` (the same lesson as the reel).
- Post the carousel on a different day from the reel, so the two do not compete for the same viewers.

## Caption
```
What happens when you type google.com (system design cheat sheet)

Your browser looks up the name (DNS), connects (TCP + TLS), then sends the request.
A nearby edge server and a load balancer decide who answers.
The app checks the cache, then the database, and your browser paints the page.

Which step surprised you most?
Send this to a friend prepping for interviews.
Save it for your next system design interview.

Full lesson: link in bio

#systemdesign #networking #dns #softwareengineer #systemdesigninterview
```

## Settings
- **Cover:** slide 1 (the hook). Check that the 4:5 grid crop shows the whole hook (it is already 4:5, nothing is cropped).
- **Alt text (slide by slide):**
  1. "You type google.com. Here's everything that happens before the page appears. An address bar with google.com, then
     the steps DNS, Connect, Request, Server, Render."
  2. "DNS turns google.com into an IP address. It checks the browser cache (miss), the OS cache (miss) and the resolver
     cache (hit): the first hit wins."
  3. "A TCP handshake between you and the server (SYN, SYN-ACK, ACK), then TLS agrees on a key so only you and the
     server can read the rest."
  4. "Your HTTP GET goes to the nearest edge, Google's front door, then to a load balancer, then to one of the servers."
  5. "The app asks the cache first, then the database only if needed, and sends the response (200 OK)."
  6. "The browser turns HTML, CSS and JS into the page. Fastest trip = the short one. Google answered in 7 ms from Sydney
     (our own test)."
  7. "Save this before your next system design interview. Watch the 30-second version on our profile. Follow
     @tech.katta.cc for daily system design. tech.katta.cc."
- **Audio:** none (a carousel has no sound). Do not add music.
- **First comment** (pin it): `Which step of the trip do you want a deep dive on next? Full lesson: link in bio`

## After posting
- Cloudflare Web Analytics, next 48 h: visits to `/learn/concept/request-travels`, referrers `instagram.com` / `l.instagram.com`.
- Instagram Insights after 7 days: saves, shares, profile visits (in the owners' notes, not the repos).
