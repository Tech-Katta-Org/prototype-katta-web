# PREPRODUCTION: "Azure apps couldn't find each other" (news, DNS)

Written by the main session (Opus), 2026-12-15, 10:07 IST factory run. This is a news reel for the 18:37 IST slot. Its linked article is syllabus 01.01 `request-travels`, the DNS step. It uses the v3 format: follow `../REEL-BRIEF.md` (lessons a–d), the viral checklist in `../REEL-FACTORY.md`, and the lessons of `../data-modelling-reel`:
- the cover is frame 0;
- kinetic words leave in 4 frames or fewer;
- counters finish on their spoken word;
- the caption is hidden during the save prompt;
- labels are at least 48 px and the hero is at least 600 px;
- the receipt-style clearance of at least 24 px above the caption pill (top about y 1331) holds;
- nothing sits in the right 150 px or the bottom 350 px.

Scaffold it from `../request-travels-reel`, which has the globe, d3-geo and the land outline.

## Source (primary only)

Azure status history (azure.status.microsoft/en-us/status/history), tracking ID **JR7S-M18**, "Mitigated - Azure DNS experiencing issues primarily in West Europe". This is a preliminary statement; the final PIR is due within about 14 days.

| Fact | Source wording (quoted or close) |
|---|---|
| When | "Between 10:55 and 16:00 UTC on 14 December 2026", which is about 5 h (16:25–21:30 IST) |
| What | "a subset of customers using Azure DNS, including Azure Private DNS zones, experienced intermittent DNS resolution failures and timeouts, primarily in the West Europe region. Some DNS queries timed out, while retried queries may have succeeded." |
| Blast radius | "Because multiple Azure services rely on DNS name resolution, customers may also have experienced connection failures…" Impacted services included Azure DNS, Azure Databricks, Azure Front Door, managed identities, Microsoft Entra ID (sign-in) and Microsoft Graph |
| Cause so far | "some backend nodes had become unhealthy and intermittently unavailable for DNS resolver infrastructure serving West Europe after reaching operational thresholds… continuing to investigate other contributing factors." |
| Fix | 11:52: some dependent services failed over from West Europe to North Europe. 14:00: "isolated an unhealthy DNS infrastructure from rotation… redirected additional DNS resolver traffic to healthy resolver infrastructure in nearby regions". 16:00: mitigated |

Rules:
- Never claim more than the source says. In particular, give no root cause beyond "unhealthy resolver nodes".
- Don't mock Azure.
- The takeaways (cache, retry, have a backup) are general practice, presented as the lesson and not as Azure's finding.
- Example names and addresses use documentation ranges only (`app.example.com`, `203.0.113.7`).

## Narration (the voice script, used exactly)

> Yesterday, Azure apps in Europe couldn't find each other. For about five hours, some DNS lookups in West Europe failed. And every call starts with one: turn a name into an address. No address, no call. So Microsoft sign-in, Front Door and Databricks stumbled too. Azure pulled the sick resolvers out and sent lookups to healthy ones nearby. The lesson: DNS is a dependency. Cache it, retry it, have a backup. Save this before your next system design interview.

## Topic chip

`NEWS · DNS`, the lesson-d component. Add a small source tag on the cover, which stays until the first beat: "Source: Azure status, 14 Dec 2026".

## Scenes (every beat cued from a word)

| # | Words | Picture |
|---|---|---|
| 0 | frame 0 / cover | Chip above a huge hook, "Azure apps couldn't **find** each other." with "find" in coral. Below it, a globe (at least 600 px) turned to Europe. A coral pulsing ring sits at West Europe (the Netherlands), and two or three app dots near it have dashed "?" lines between them. Small motion from frame 0. |
| 1 | "For about five hours" | A UTC clock counter runs 10:55 → 16:00, finishing on "hours". It shows the label "14 Dec · UTC". |
| 2 | "some DNS lookups in West Europe failed" | App dots send lookup arrows to a resolver box labelled "DNS resolver · West Europe". Some arrows bounce back as coral ✕ (intermittent: not all of them). |
| 3 | "every call starts with one: turn a name into an address" | A phone-book card: `app.example.com` → `203.0.113.7`. The address fills in on "address". Kinetic "NAME → ADDRESS". |
| 4 | "No address, no call." | The address field goes blank and coral, and the call arrow snaps. Kinetic "NO ADDRESS = NO CALL". |
| 5 | "So Microsoft sign-in, Front Door and Databricks stumbled too." | Three service tiles (Sign-in (Entra ID), Front Door, Databricks), each chained by a thin line to the DNS box, tip and dim coral one by one, each on its own word. |
| 6 | "Azure pulled the sick resolvers out and sent lookups to healthy ones nearby." | The coral resolver slides out of the row. Lookup arrows re-route to two lilac resolvers labelled "nearby regions", and ✓ marks return. |
| 7 | "The lesson: DNS is a dependency." | Kinetic "DNS = DEPENDENCY". The app has a chain to the DNS box, drawn in lilac. |
| 8 | "Cache it, retry it, have a backup." | Three lilac chips pop, each on its word: "CACHE (respect TTL)", "RETRY (with backoff)", "BACKUP RESOLVER". |
| 9 | "Save this before your next system design interview." | Bookmark save prompt (caption hidden), then the end card: wordmark, tech.katta.cc, "How a request travels", "link in bio", and the globe in its frame-0 pose (the loop). |

## Colours

The globe palette: coral is the failure (failed lookups, the sick resolver, the stumbling services); lilac `#E8D2FF` and periwinkle are healthy and the fix; white is neutral; the background is the site's dark theme.

## POST.md

First line: "Azure outage: apps in West Europe couldn't find each other for ~5 hours. It was DNS."

Then:
- the story, in 3 short lines from the source;
- the → fix lines (cache, retry, backup resolver);
- a question to the viewer: "Does your app survive a DNS outage?";
- "Send this to the friend who says it's never DNS.";
- a save line;
- "System design in 30 seconds · Part N";
- "Source: Azure status history, tracking ID JR7S-M18";
- "Full lesson: link in bio".

Hashtags (5): #systemdesign #dns #azure #outage #softwareengineer.

## Checks before ready

- Every fact matches the source table, and nothing beyond it is added.
- Times are UTC and say so.
- The clearance and right-150 / bottom-350 rules hold.
