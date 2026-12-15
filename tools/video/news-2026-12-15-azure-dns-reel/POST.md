# Instagram post: "Azure apps couldn't find each other" reel (News, DNS), v3

The reel `out/news-2026-12-15-azure-dns-reel.mp4` (1080x1920, 34.9 s) and its cover `out/cover.png` (frame 0). Also works on
YouTube Shorts and LinkedIn. The voice is the real ElevenLabs voice (Ava). It is a news reel for the 18:37 IST slot on
15 Dec 2026; the facts come only from the Azure status history entry (tracking ID JR7S-M18), a preliminary statement.

## Before posting (once)
- **Link in bio:** the "How a request travels" lesson on tech.katta.cc (syllabus 01.01 `request-travels`, the DNS step;
  check the route when the site is live).
- Check the status page once more before posting: if the final post-incident review has been published and changes a fact
  (times, services, cause), fix the caption first. Nothing in the reel goes beyond "unhealthy resolver nodes".

## Caption
```
Azure DNS issue: some apps in West Europe intermittently couldn't resolve names for ~5 hours. It was DNS.

On 14 Dec, between 10:55 and 16:00 UTC, some customers saw intermittent DNS lookup failures and timeouts, mostly in West Europe.
Every call starts with a lookup (a name turned into an address), so no address meant no call. Azure lists Microsoft Entra ID (sign-in), Front Door and Databricks among the impacted services.
Azure took the unhealthy DNS infrastructure out of rotation and sent lookups to healthy resolvers in nearby regions.

The lesson for your own app:
→ cache the answer (and respect the TTL)
→ retry with backoff
→ have a backup resolver

Does your app survive a DNS outage?
Send this to the friend who says it's never DNS.
Save it for your next system design interview.

System design in 30 seconds · Part 4
Source: Azure status history, tracking ID JR7S-M18
Full lesson: link in bio

#systemdesign #dns #azure #cloudcomputing #softwareengineer
```

## Settings
- **Cover:** `out/cover.png` is frame 0: the NEWS · DNS chip, "Some Azure apps couldn’t find each other." (find in coral), a
  globe turned to Europe with a pulsing coral ring at West Europe and three app dots joined by dashed coral "?" lines, and
  the small tag "Source: Azure status, 14 Dec 2026". Check the grid crop (centre 1080x1350) shows the whole hook:
  `ffmpeg -v error -y -i out/cover.png -vf "crop=1080:1350:0:285" out/cover-grid.png`.
- **Alt text:** "A lilac NEWS · DNS label above the text Some Azure apps couldn’t find each other, with find in coral, over a globe
  turned to Europe with a pulsing coral ring at West Europe and three app dots joined by dashed lines marked with question
  marks. A UTC clock counts from 10:55 to 16:00, about 5 hours, on 14 Dec. A tag says intermittent, some customers. Apps send DNS lookups to a resolver in West
  Europe and some fail, shown as red crosses (SOME FAILED). A phone-book card shows app.example.com and its address 203.0.113.7; the
  address goes blank and the call arrow snaps: no address, no call. Three service tiles, Sign-in, Front Door and
  Databricks, are chained to the resolver and tip over one by one. The sick resolver slides out and lookups re-route to two
  healthy resolvers in nearby regions. DNS is a dependency, drawn as a chain from the app to the resolver. Three chips:
  cache (respect TTL), retry (with backoff), backup resolver. Save this before your next system design interview.
  tech.katta.cc, How a request travels. Source: Azure status history, tracking ID JR7S-M18."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `Which DNS lookups does your app make on its critical path, and what happens when one of them times out? Full lesson: link in bio`

## After posting
- Cloudflare Web Analytics, next 48 h: visits to the lesson page, referrers `instagram.com` / `l.instagram.com`.
- Instagram Insights after 7 days: views, saves, shares, profile visits (in the owners' notes, not the repos).
- When Microsoft publishes the final post-incident review (due within about 14 days), consider a follow-up if it changes the story.
