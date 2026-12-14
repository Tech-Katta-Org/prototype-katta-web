# OSI model reel (v3, attention): pre-production (Opus, 2026-12-14)

v2 was correct but slide-like. v3 follows the "Attention rules" in BRIEF.md. Research: as in v2 (git history): TLS maps
to layer 6, session barely separate (IBM; Pearson IT); IP fixed end to end, MAC per hop (Rutgers, CMU notes); L4 sees
ports, L7 decrypts and reads the URL (F5, A10, HAProxy). Source of truth.

## Narration (about 33 s)

Your tap goes seven layers deep before it leaves your phone. Seven: HTTP writes "get the menu". Six and five: TLS locks
it. Four: TCP chops it into numbered pieces for port four forty-three. Three: IP writes the server's address. Two:
Wi-Fi addresses the next hop. One: it leaves as radio waves. And that's why a layer four load balancer only sees
ports, while a layer seven one can read the URL. Save this for your next system design.

## Voice script

```
Your tap goes SEVEN layers deep / before it leaves your phone. //
SEVEN: / HTTP writes "get the menu". /
SIX and FIVE: / TLS LOCKS it. /
FOUR: / TCP chops it into numbered pieces / for port four-forty-three. /
THREE: / IP writes the server's ADDRESS. /
TWO: / Wi-Fi addresses the NEXT hop. /
ONE: / it leaves as RADIO waves. //
And that's why a layer FOUR load balancer only sees ports, / while a layer SEVEN one can read the URL. //
Save this for your next system design.
```

## Scenes

| # | Cue | Screen |
|---|---|---|
| 1 | frame 1 | a finger taps a big phone; seven glowing slabs burst out of it and fan upward like a deck; huge text "Your tap, 7 layers deep." |
| 2 | "SEVEN" | one big slab fills the width: huge "7" + "HTTP" and the message chip `GET /menu` |
| 3 | "SIX and FIVE" | slab "6·5 TLS": a padlock slams shut over the message; the text scrambles to hex |
| 4 | "FOUR" | slab "4 TCP": the message chops into three pieces 1 2 3, a big chip ":443" |
| 5 | "THREE" | slab "3 IP": an address label `203.0.113.10` stamps on |
| 6 | "TWO" | slab "2 Wi-Fi": a "next hop" label with a MAC `3c:22:fb:01` stamps on |
| 7 | "RADIO waves" | the whole packet dissolves into radio waves leaving the phone, full screen |
| 8 | "layer FOUR" | split screen: left "L4" sees only `:443` with the lock closed (grey) |
| 9 | "layer SEVEN" | right "L7": the lock opens and `GET /menu` shows (white) |
| 10 | "Save this" | "Save this for your next system design." + bookmark icon |
| 11 | after the voice | end card: tech.katta.cc, "OSI model", "link in bio" |

Each slab scene: the stack of passed slabs shrinks into a column at the left so the viewer sees progress 7 → 1.

## Colours

Slabs in the periwinkle family, lighter for higher layers (`#8E96C8` … `#424A7C`), dark text on the lightest two;
white for the current big number and label; coral only for the closed lock and the hex scramble moment; a `#2C3355`
radial glow. Never green, mint, peach, yellow, red, marigold.
