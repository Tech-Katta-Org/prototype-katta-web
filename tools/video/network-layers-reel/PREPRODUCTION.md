# Networking layers reel (v3, attention): pre-production (Opus, 2026-12-14)

v2 was correct but slide-like. v3 follows the "Attention rules" in BRIEF.md: lead with a surprising truth. Research: as
in v2 (git history): APs forward by MAC, routers read IP and rewrite layer 2, home NAT, TTL drops per hop, only an L7
device decrypts and reads the URL. Source of truth.

## Narration (about 32 s)

Your router has no idea what you ordered. Sofia taps Order. Her Wi-Fi reads one thing: which device is next. Her
router reads one thing: the address, and swaps in her home's public one. A dozen routers later, still just the address,
and a counter that drops at every hop so lost packets die. Only Uber Eats' layer seven load balancer opens the envelope
and reads "post orders". So a router can't block a URL. A layer seven load balancer can. Save this before your next
debugging session.

## Voice script

```
Your router has NO idea / what you ordered. //
Sofia taps Order. /
Her Wi-Fi reads ONE thing: / which device is next. /
Her router reads ONE thing: / the address, / and swaps in her home's public one. /
A dozen routers later, / STILL just the address, / and a counter that drops at every hop / so lost packets DIE. //
Only Uber Eats' layer SEVEN load balancer / opens the envelope / and reads "post orders". //
So a router CAN'T block a URL. / A layer seven load balancer CAN. //
Save this before your next debugging session.
```

## Scenes

| # | Cue | Screen |
|---|---|---|
| 1 | frame 1 | a big router icon with a closed padlock over a blurred "POST /orders" note; huge text "Your router can't see your order." |
| 2 | "taps Order" | a big sealed envelope (the packet) leaves Sofia's phone with four labels on its outside: MAC, IP, port, and a sealed flap |
| 3 | "Wi-Fi reads ONE thing" | big Wi-Fi icon; a spotlight lights only the MAC label; everything else dim |
| 4 | "router reads ONE thing" | big router; the spotlight jumps to the IP label `203.0.113.10` |
| 5 | "public one" | the from-address flips `192.168.1.20` → `198.51.100.7` (white flash) |
| 6 | "A dozen routers" | the envelope zips through a row of 12 small routers; a TTL chip counts 64 → 52 |
| 7 | "packets DIE" | a small inset: an envelope looping between two routers, TTL hits 0, it pops (white cross) |
| 8 | "layer SEVEN" | a big load balancer opens the envelope flap; the note "POST /orders" slides out, white |
| 9 | "router CAN'T" | split: router with rule "block /orders" crossed out (coral) |
| 10 | "load balancer CAN" | L7 load balancer with rule "block /admin" ticked (white) |
| 11 | "Save this" | "Save this before your next debugging session." + bookmark icon |
| 12 | after the voice | end card: tech.katta.cc, "Networking layers", "link in bio" |

## Colours

Periwinkle `#7E86B8` machines on indigo with a `#2C3355` radial glow; the spotlight white; coral for the packet in
flight, the closed lock and the router's failed rule; white for the reads and the L7 rule. Never green, mint, peach,
yellow, red, marigold.
