# Instagram post: "Your router can't see your order" reel (Networking layers), v3

The reel `out/network-layers-reel.mp4` (1080x1920) and its cover `out/cover.png`. Also works on YouTube Shorts and
LinkedIn. The voice is the real ElevenLabs voice (Ava).

## Before posting (once)
- **Link in bio:** the networking layers lesson on tech.katta.cc (check the route when the site is live).

## Caption
```
Networking layers: your router can't see your order.

Your Wi-Fi reads one label: the MAC, which device is next.
Your router reads one label: the IP address. It also swaps in your home's public IP.
Every hop lowers a counter (TTL), so a lost packet dies instead of looping forever.
Only a layer 7 load balancer ends HTTPS and reads the request: POST /orders.

That's why a router can't block a URL, and a layer 7 load balancer can.

Which layer do you check first when a request goes missing?
Send this to the friend who still thinks the router sees everything.
Save it for your next system design interview.

System design in 30 seconds · Part 2
Full lesson: link in bio

#networking #osimodel #systemdesign #computernetworks #softwareengineer
```

## Settings
- **Cover:** `out/cover.png`. Check the grid crop (centre 1080x1350) shows the whole hook:
  `ffmpeg -v error -y -i out/cover.png -vf "crop=1080:1350:0:285" out/cover-grid.png`.
- **Alt text:** "A router with a closed coral padlock over a blurred note that reads POST /orders, under the text: Your router can't see
  your order. Sofia taps Order and a sealed envelope leaves her phone with four labels: MAC, IP, port and a sealed flap. The
  Wi-Fi access point reads only the MAC label; the router reads only the IP label and swaps the from-address 192.168.1.20 for
  198.51.100.7. The envelope hops through twelve routers while a counter, the TTL, drops from 64 to 52. A lost packet loops
  between two routers until its TTL reaches 0 and it pops with a white cross. A layer 7 load balancer opens the envelope and
  reads POST /orders. The router panel shows the rule block /admin with a coral cross; the layer 7 load balancer panel shows the same rule with a white tick.
  Save this before your next debugging session. tech.katta.cc, Networking layers."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `Which layer do you reach for first when a request goes missing? Full lesson: link in bio`

## After posting
- Cloudflare Web Analytics, next 48 h: visits to the networking layers lesson, referrers `instagram.com` / `l.instagram.com`.
- Instagram Insights after 7 days: views, saves, shares, profile visits (in the owners' notes, not the repos).
