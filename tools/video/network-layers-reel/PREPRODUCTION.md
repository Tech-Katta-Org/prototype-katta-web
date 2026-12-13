# Networking layers reel (v2): pre-production (Opus, 2026-12-14)

Replaces the first network-layers reel (too shallow). The OSI reel covers what each layer adds; this one follows one
request hop by hop and shows which layers each machine reads. Source of truth.

## 1. Research

| Claim | Verdict | Source / note |
|---|---|---|
| A Wi-Fi access point bridges at layer 2: it forwards by MAC address | true | Rutgers wireless notes; 802.11 addressing |
| A router reads layer 3 (the IP header) to pick the next hop, and writes a new layer-2 header for that hop | true | CMU LAN lecture; Rutgers notes |
| A home router does NAT: swaps the private source address (e.g. 192.168.1.20) for its public one | true | standard (RFC 1918 private ranges) |
| Every router lowers the IP TTL by one; at zero the packet is dropped, so a packet caught in a loop dies | true | RFC 791 / standard |
| A path crosses roughly a dozen routers | fair typical count (traceroute usually shows 10–20 hops); said as "a dozen" | |
| A layer-4 load balancer reads addresses and ports; a layer-7 one terminates TLS and reads the HTTP request | true | F5 / A10 / HAProxy glossaries (see the OSI reel) |
| A plain router can't block a URL (it never reads above layer 3, and the URL is inside TLS); a layer-7 load balancer can | true for a plain router; firewalls with TLS inspection are a different device (not claimed) | |
| Addresses on screen | documentation and private ranges only: 192.168.1.20, 198.51.100.7, 203.0.113.10 | |

## 2. Narration (final words)

Your request crosses a dozen machines, and each one reads only the layers it needs. Sofia taps Order in New York. Her
Wi-Fi access point reads layer two: the MAC address, which device is next. Her home router reads layer three, the IP
address. It swaps her private address for a public one and picks the next hop. A dozen routers later, each one has read
only layer three, and lowered a counter called TTL, so a packet stuck in a loop dies. Uber Eats' load balancer reads
layer four, the port, or layer seven, the URL. The server reads all of it, down to POST slash orders. That's why a
plain router can't block a URL, but a layer seven load balancer can. The full lesson is at tech dot katta dot cc.

About 132 words, 50 s.

## 3. Voice script

```
Your request crosses a DOZEN machines, / and each one reads only the layers it NEEDS. //
Sofia taps Order in New York. /
Her Wi-Fi access point reads layer TWO: / the MAC address, / which device is next. //
Her home router reads layer THREE, / the IP address. /
It SWAPS her private address for a public one / and picks the next hop. //
A dozen routers later, / each one has read ONLY layer three, /
and lowered a counter called T-T-L, / so a packet stuck in a loop DIES. //
Uber Eats' load balancer reads layer FOUR, / the port, / or layer SEVEN, / the URL. /
The server reads ALL of it, / down to POST slash orders. //
That's why a plain router CAN'T block a URL, / but a layer seven load balancer CAN. //
The full lesson is at tech dot katta dot cc.
```

## 4. Scenes

One picture: **a path of machines** drawn as a winding line (top to bottom fits the 9:16 frame): phone → access
point → home router → router ×12 (drawn as a compressed chain "× 12") → load balancer → server. Beside the path, **the
packet** as a 4-layer card stack (L2 frame, L3 IP, L4 TCP, L7 HTTP); at each machine, the layers it reads light up and
the rest stay dim. Top line: "Reads L2", "Reads L3", etc.

| # | Cue | Top line | Picture |
|---|---|---|---|
| 1 | frame 1 (hook, no pill) | hook text | the path dim; the packet card dim |
| 2 | "taps Order" | | phone lights; packet card shows all four layers (L7 `POST /orders`, L4 `:443`, L3 `from 192.168.1.20 to 203.0.113.10`, L2 `to MAC of AP`) |
| 3 | "access point" | "Reads L2" | the AP lights; only the L2 row lights on the packet |
| 4 | "home router" | "Reads L3" | the router lights; the L3 row lights |
| 5 | "SWAPS" | "NAT" | the L3 source flips `192.168.1.20` → `198.51.100.7` (white flash) |
| 6 | "next hop" | | the L2 row rewrites to `to MAC of next router` |
| 7 | "A dozen routers" | "Reads L3 × 12" | the packet travels the "× 12" chain; the L3 row stays lit |
| 8 | "TTL" | "TTL 64 → 52" | a TTL field on the L3 row counts down 64 → 52 across the chain |
| 9 | "loop DIES" | | a small inset: a packet circling two routers, TTL counting to 0, then a white cross |
| 10 | "layer FOUR" | "L4: reads the port" | the load balancer lights; the L4 row lights (`:443`) |
| 11 | "layer SEVEN" | "L7: reads the URL" | a lock on the L7 row opens; the L7 row lights (`POST /orders`) |
| 12 | "The server reads ALL" | "Reads L2–L7" | the server lights; all rows light |
| 13 | "plain router CAN'T" | "Router: no URL" | back on a router icon: the L7 row stays locked and dim; a white cross on "block /orders" |
| 14 | "load balancer CAN" | "L7 LB: can" | the L7 load balancer with a rule `block /admin` and a white tick |
| 15 | "The full lesson" | end card: tech.katta.cc, "Networking layers", "link in bio" | |

Text ≥ 40 px inside x 60–1020, y 250–1480; addresses and fields in Geist Mono.

## 5. Colour scheme

| Role | Colour |
|---|---|
| Background / cards | `#121218` / `#1C1B24` |
| Machines on the path | periwinkle `#7E86B8` icons on indigo `#2C3355`; the current machine lit white-outlined |
| Packet rows, dim / lit | dim `#181B2C` with `#ABA6BC` text / lit: the periwinkle family by layer (L7 `#8E96C8`, L4 `#666EA3`, L3 `#545C90`, L2 `#424A7C`) with white text |
| The packet in flight | coral `#FF6B4A` dot |
| Changes (NAT swap, MAC rewrite, TTL) | white flash |
| Lock | `#ABA6BC` closed, white open |
| Never | green, mint, peach, yellow, red, marigold |

## 6. Implementation

One Sonnet 5.5 agent at high effort reworks this folder (reuse what fits); new stand-in voice. Opus reviews the contact
sheet plus close frames at scenes 5, 8, 13 before upload.
