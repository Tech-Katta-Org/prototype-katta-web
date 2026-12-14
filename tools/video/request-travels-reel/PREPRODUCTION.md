# PREPRODUCTION: "Google answered in 7 ms" (How a request travels), v3

Written by the main session (Opus), 2026-12-15. This is a v3 rebuild of the existing reel: keep its globe, arcs, door
and colours, and replace the narration, the hook, the pacing and the ending, following `../REEL-BRIEF.md` (attention
rules, lessons a–d) and the viral checklist in `../REEL-FACTORY.md`. Models: `../network-layers-reel`, `../caching-reel`.

## Research

| Fact | Value | Source / note |
|---|---|---|
| Sydney to Singapore, great circle | about 6,300 km | standard great-circle distance |
| Light in optical fibre | about 200,000 km/s (refractive index about 1.47) | physics; real cable paths are longer, so 63 ms is a floor |
| Round trip, Sydney to Singapore to Sydney | 2 × 6,300 / 200,000 s = **63 ms at least** | computed |
| Google's reply from Sydney | **7 ms** | our own test (as in the v1 reel); marked "our own test" on screen |
| Who answered | Google's edge (a front-end server near users) ends the connection close to the user | Google Cloud docs on Google's edge network and Points of Presence |

## Narration (the voice script, used exactly)

> Google answered in seven milliseconds. Physics says it can't. Sofia, in Sydney, opens Google. Google has a data center in Singapore, six thousand three hundred kilometres away. Light in a fibre cable needs at least sixty-three milliseconds, there and back. So who replied in seven? A front door: an edge server Google keeps right in Sydney. The fastest trip is the short one. Save this before your next system design interview.

About 430 characters, about 31–33 s. Display forms: "seven milliseconds" → "7 ms", "six thousand three hundred kilometres" → "6,300 km", "sixty-three milliseconds" → "63 ms".

## Topic chip

`HOW A REQUEST TRAVELS`: lilac `#E8D2FF` caps pill at frame 0 and on the cover, docking at about 2.6 s into the top-left label, the same component as `caching-reel` (lesson d).

## Scenes (each beat is cued from a word; something changes every 1.5–2 s)

| # | Words | Picture |
|---|---|---|
| 0 | (frame 0 and cover) | Chip above a huge hook, "Google answered in **7 ms**." with 7 ms in coral. Behind it, a stopwatch frozen at 7 ms over the globe. There is no fade-in: the text is fully on at frame 0. |
| 1 | "Physics says it can't." | Kinetic word "IMPOSSIBLE?" with a short shake. The globe starts turning toward Australia. |
| 2 | "Sofia, in Sydney, opens Google." | The globe lands on Sydney: coral dot, "Sydney" tag, a small phone icon with a G search bar tapping. |
| 3 | "data center in Singapore, 6,300 km away" | A grey data-center dot and "Singapore" tag. A dashed arc draws out and a distance ruler counts to "6,300 km". |
| 4 | "Light in a fibre cable … 63 ms, there and back" | A coral light pulse runs out along the arc, a white one runs back, and a big counter climbs 0 → 63 ms in step with the pulse. Small note: "at least, at the speed of light in glass". |
| 5 | "So who replied in seven?" | Two bars on one scale: 63 ms long, 7 ms tiny. A "7 ms (our own test)" label, and a big coral "?". |
| 6 | "A front door: an edge server Google keeps right in Sydney." | The long arc snaps and dims with a white cross. A lilac door opens beside the Sydney dot, labelled "edge server, Sydney". A short coral out-and-white-back loop around it, with the counter showing 7 ms. |
| 7 | "The fastest trip is the short one." | Payoff: the globe pulls back and lilac door dots light up worldwide ("example places" in small text). The kinetic word is "SHORT TRIP". |
| 8 | "Save this before your next system design interview." | Bookmark save prompt (as in the v3 reels), then the end card: wordmark, tech.katta.cc, "How a request travels", "link in bio", and the globe in its frame-0 pose so the loop is clean. |

## Colours (globe palette, as in the existing reel)

| Use | Colour |
|---|---|
| Background | the site's dark theme (`common.css`) |
| Problem, the user's request, light out | coral |
| Reply, light back | white |
| Google, the edge, the door | lilac `#E8D2FF` and periwinkle |
| Data centre, inactive | grey |
| Captions | pill captions with word highlight; never covering the hero |

## Checks before ready

- Every frame passes `--audit` (text ≥ 40 px for labels, ≥ 56 px for main text, inside the safe area).
- Nothing in the right 150 px or the bottom 350 px matters.
- 63 ms is shown as a floor ("at least"), and 7 ms is labelled "our own test".
