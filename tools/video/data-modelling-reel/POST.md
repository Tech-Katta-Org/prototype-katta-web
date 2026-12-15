# Instagram post: "Sofia's receipt changed" reel (Data modelling), v3

The reel `out/data-modelling-reel.mp4` (1080x1920, 33.2 s) and its cover `out/cover.png` (frame 0). Also works on YouTube
Shorts and LinkedIn. The voice is the real ElevenLabs voice (Ava).

## Before posting (once)
- **Link in bio:** the "Data modelling" lesson on tech.katta.cc (syllabus 01.04 `data-modelling`; check the route when the
  site is live).

## Caption
```
Data modelling: Sofia's receipt changed a week after she paid.
Reference vs snapshot: the database design mistake behind it, and the one-column fix.

Last Friday her pizza cost $14. Today the restaurant raised it to $16, and her old receipt now says $16 too.
Why? The order didn't store a price. It stored a link to the menu item, so when the menu moved, the receipt moved with it.

The fix:
→ copy the price into the order the moment she pays (price_paid)
→ a menu price can change; a receipt never should

Have you ever seen an old record change because a price, a name or an address was edited somewhere else?
Send this to the teammate who stores a foreign key where a snapshot belongs.
Save it for your next system design interview.

System design in 30 seconds · Part N
Full lesson: link in bio
(An imagined example; Joe's Pizza and the prices are made up.)

#systemdesign #datamodeling #databases #backenddevelopment #softwareengineer
```

## Settings
- **Cover:** `out/cover.png` is frame 0: the DATA MODELLING chip, "Sofia's receipt changed." (changed in coral) and a big receipt
  from Joe's Pizza whose $14.00 is struck out in coral with a coral $16.00 under it, and "an imagined example" on its footer. Check the grid crop (centre
  1080x1350) shows the whole hook:
  `ffmpeg -v error -y -i out/cover.png -vf "crop=1080:1350:0:285" out/cover-grid.png`.
- **Alt text:** "A lilac DATA MODELLING label above the text Sofia's receipt changed, over a big receipt from Joe's Pizza for a
  Margherita at $14.00 struck through in coral, with a coral $16.00 under it, marked an imagined example. A PAID Friday
  stamp lands on the receipt and a calendar flips from Friday to next Friday. Last Friday the pizza cost $14. Today the restaurant's menu
  tablet changes the Margherita from $14 to $16, and the old receipt flips to $16 too: WRONG. The receipt turns over into
  a database row: the orders table holds id 812 and item_id 42 but no price, with a dashed link to the menu_items table
  (id 42, Margherita, $16). When the menu price moves to $18 and back, the receipt moves with it. The fix: a camera flash
  copies the price into the order as price_paid $14.00 and a padlock closes. On a split screen the menu keeps changing
  while the receipt stays at $14.00: a receipt is history. Save this before your next system design interview.
  tech.katta.cc, Data modelling."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `Which of your tables reads a price (or a name, or an address) from another table at display time instead of copying it when the order is made? Full lesson: link in bio`

## After posting
- Cloudflare Web Analytics, next 48 h: visits to the lesson page, referrers `instagram.com` / `l.instagram.com`.
- Instagram Insights after 7 days: views, saves, shares, profile visits (in the owners' notes, not the repos).
