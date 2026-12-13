# OSI model reel: pre-production (Opus, 2026-12-14)

Order of work for every reel (owner, 2026-12-14): research, narration, voice script, scenes, colour scheme, then the
implementation. This file is the source of truth; the build follows it.

## 1. Research (what is true, and what the reel may claim)

| Claim in the reel | Verdict | Source / note |
|---|---|---|
| 7 OSI layers; real networks run TCP/IP's 4, but the layer numbers are what engineers say ("L4", "L7") | true | IBM, "What is the OSI model?"; Pearson IT, "OSI and TCP/IP Model Layers" |
| HTTP is layer 7 and writes the request (`GET /menu`) | true | standard |
| TLS is usually mapped to layer 6 (encryption); in TCP/IP it runs on top of TCP inside the application layer | true as a teaching mapping | IBM; Pearson IT |
| Layer 5 (session) is barely a separate layer today: TLS and the app do its job | true | Pearson IT; the mapping is a convention, not a rule |
| TCP (layer 4) adds ports (443 for HTTPS), numbers the bytes in order, resends what is lost | true (sequence numbers count bytes; the reel shows "pieces 1, 2, 3", a fair simplification) | standard |
| IP (layer 3) adds source and destination address; they stay the same end to end (no NAT on the way) | true; NAT at Sofia's home router changes the source, so the reel speaks of the **server's** address only | Cisco community thread; Rutgers wireless notes |
| Layer 2 (Wi-Fi / Ethernet) adds MAC addresses for the **next hop**; every router rewrites them | true | Rutgers and CMU lecture notes |
| Layer 1 carries bits as radio, light or voltage | true | standard |
| An L4 load balancer sees addresses and ports and forwards encrypted bytes; an L7 one terminates TLS, reads the HTTP request and can route by URL, header or cookie | true (an L4 can also peek at the TLS SNI host name: not claimed) | F5 glossary; A10 Networks; HAProxy glossary |

Not claimed, on purpose: exact header sizes, QUIC/HTTP/3 (runs over UDP: a different reel), NAT details.

## 2. Narration (final words, read exactly)

Every tap on your phone goes down seven layers. Here's what each one adds. Seven, application: HTTP writes the
request, GET slash menu. Six, presentation: TLS encrypts it. Five, session: barely its own layer today; TLS and the app
handle it. Four, transport: TCP adds port four forty-three, numbers the pieces, and resends lost ones. Three, network:
IP adds the server's address, and it stays the same the whole trip. Two, data link: Wi-Fi adds the MAC address of the
next hop, rewritten at every router. One, physical: it leaves as radio waves. So a layer four load balancer sees only
addresses and ports. A layer seven one decrypts the request, and can route by URL. The full lesson is at tech dot
katta dot cc.

124 words, about 48 s.

## 3. Voice script (how it is read)

For the real voice later and for checking the stand-in. `/` = short pause, `//` = longer pause, CAPS = stress.

```
Every tap on your phone goes down SEVEN layers. / Here's what each one ADDS. //
SEVEN, / application: / HTTP writes the request, / GET slash menu. //
SIX, / presentation: / TLS ENCRYPTS it. //
FIVE, / session: / barely its own layer today; / TLS and the app handle it. //
FOUR, / transport: / TCP adds port four-forty-three, / numbers the pieces, / and RESENDS lost ones. //
THREE, / network: / IP adds the server's address, / and it stays the SAME the whole trip. //
TWO, / data link: / Wi-Fi adds the MAC address of the NEXT hop, / REWRITTEN at every router. //
ONE, / physical: / it leaves as radio waves. //
So a layer FOUR load balancer sees only addresses and ports. /
A layer SEVEN one DECRYPTS the request, / and can route by URL. //
The full lesson is at tech dot katta dot cc.
```

Say: "T-L-S", "H-T-T-P", "T-C-P", "I-P", "U-R-L" letter by letter; "MAC" as "mack"; "four-forty-three"; "Wi-Fi" as "why-fye".

## 4. Scenes (every change cued to the word in quotes)

One picture for the whole reel: **the layer stack** on the left (rows 7 to 1, top to bottom) and **the packet** on the
right, growing one header per layer. A big header line at the top says where we are.

| # | Cue | Top line | Stack (left) | Packet (right) / extra |
|---|---|---|---|---|
| 1 | frame 1 (hook, no caption pill) | hook text "Every tap goes down 7 layers." | all 7 rows dim, numbered | Sofia's phone, small, at the bottom |
| 2 | "Here's" | "7 → 1" | rows dim | empty packet outline |
| 3 | "Seven" | "Layer 7 · Application" | row 7 lit | block `HTTP` with `GET /menu` and `Host: ubereats.example` |
| 4 | "Six" | "Layer 6 · Presentation" | row 6 lit | a `TLS` block wraps HTTP; the GET text turns to dim hex `9f 3a c1 …` and a lock |
| 5 | "Five" | "Layer 5 · Session" | row 5 lit, then greys with a small tag "done by TLS + app" | no new block |
| 6 | "Four" | "Layer 4 · Transport" | row 4 lit | `TCP` block: `port 443`; the packet splits into pieces 1, 2, 3; at "resends", piece 2 drops (coral) and a new piece 2 arrives (white) |
| 7 | "Three" | "Layer 3 · Network" | row 3 lit | `IP` block: `to 203.0.113.10`; at "same", a pin icon on it: "unchanged end to end" |
| 8 | "Two" | "Layer 2 · Data link" | row 2 lit | `Wi-Fi` block: `to MAC 3c:22:fb:01` ; at "rewritten", a router hop: the MAC block flips to `to MAC 7a:10:e4:9c` while the IP block stays still |
| 9 | "One" | "Layer 1 · Physical" | row 1 lit | the whole packet turns into radio waves leaving the phone |
| 10 | "layer four load" | "L4 vs L7" | rows 4 and 7 highlighted | card "L4 load balancer" sees `203.0.113.10 : 443` and a lock (it can't read inside) |
| 11 | "layer seven one" | "L4 vs L7" | | card "L7 load balancer" unlocks: sees `GET /menu` → routes to "menu service" |
| 12 | "The full lesson" | end card: tech.katta.cc, "OSI model", "link in bio"; stack dimmed behind | | |

Rules: text ≥ 40 px inside x 60–1020, y 250–1480; the packet labels in Geist Mono; no "Our own estimates" line (no
Uber Eats traffic numbers in this reel); documentation IP and a made-up MAC only.

## 5. Colour scheme

| Role | Colour |
|---|---|
| Background / cards | `#121218` / `#1C1B24` |
| Layer rows, dim | `#181B2C` fill, `#2C3355` outline, numbers `#ABA6BC` |
| Layer row, lit (current) | `#7E86B8` fill, white number and name |
| Layers already passed | `#2C3355` fill, `#D9D5E6` text |
| Header blocks in the packet, inner to outer | HTTP `#8E96C8`, TLS `#7E86B8`, TCP `#666EA3`, IP `#545C90`, Wi-Fi `#424A7C` (one periwinkle family, lighter = higher layer), labels `#D9D5E6`, values white |
| The lost piece / problem | coral `#FF6B4A` (only here) |
| The answer, the resent piece, "unchanged" pin | white `#FFFFFF` |
| Load balancer cards | `#1C1B24` with a `#7E86B8` outline; the lock `#ABA6BC`, unlocked white |
| Never | green, mint, peach, yellow, red, marigold |

## 6. Implementation

By one Sonnet 5.5 agent at high effort, from this file and `/tmp/…/reels/BRIEF.md`; Opus reviews the contact sheet and
three close frames (scenes 6, 8, 11) against sections 1, 4 and 5 before upload.
