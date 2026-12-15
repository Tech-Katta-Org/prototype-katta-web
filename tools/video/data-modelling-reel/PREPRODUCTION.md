# PREPRODUCTION: "Sofia's receipt changed" (Data modelling)

Written by the main session (Opus), 2026-12-15. Syllabus 01.04 `data-modelling`, using the syllabus's own failure: "an order stores the menu item's price by reference; the restaurant edits the price and last week's receipts change." It is the v3 format: follow `../REEL-BRIEF.md` (lessons a–d), the viral checklist in `../REEL-FACTORY.md`, and the lessons of `../numbers-estimation-reel` and `../request-travels-reel`:
- the cover is frame 0;
- kinetic words leave in 4 frames or fewer;
- counters finish on their spoken word;
- the caption is hidden during the save text;
- labels are at least 48 px;
- the hero is at least 600 px.

It continues Joe's Pizza ($14 to $16) from the caching reel, so the series feels connected.

## Research

| Fact | Value | Note |
|---|---|---|
| The failure | An order row holds `item_id` only. The receipt reads the price from `menu_items` at display time, so a menu edit rewrites history | the syllabus's failure case; a common real bug |
| The fix | Copy the price (and the item name) into the order line at checkout (`price_paid`), a deliberate denormalisation | standard practice; Stripe and Shopify order lines store the unit price at purchase |
| Numbers | Margherita at Joe's Pizza, $14 last Friday, $16 today | an imagined example, the same as the caching reel |

## Narration (the voice script, used exactly)

> Sofia's receipt changed a week after she paid. Last Friday, her pizza cost fourteen dollars. Today the restaurant raised it to sixteen, and her old receipt now says sixteen too. Why? The order didn't store a price. It stored a link to the menu item, and the menu moved. The fix: copy the price into the order the moment she pays. A menu price can change. A receipt never should. Save this before your next system design interview.

Display forms: "fourteen dollars" → "$14"; "sixteen" → "$16".

## Topic chip

`DATA MODELLING`, the lesson-d component.

## Scenes (every beat cued from a word)

| # | Words | Picture |
|---|---|---|
| 0 | frame 0 / cover | Chip above a huge hook, "Sofia's receipt **changed**." with "changed" in coral. Below it, a big receipt card (at least 600 px wide): "Joe's Pizza · Margherita · $14.00" with the 14 glitching toward 16. Fully visible, with small motion from frame 0. |
| 1 | "a week after she paid" | A "PAID ✓ Fri" stamp lands on the receipt, and a calendar chip flips Fri → next Fri. |
| 2 | "Last Friday, her pizza cost fourteen dollars." | A clean receipt with "$14.00" highlighted white; kinetic "$14". |
| 3 | "Today the restaurant raised it to sixteen" | The restaurant's menu tablet slides in beside the receipt: Margherita $14 → **$16** (coral flip). |
| 4 | "and her old receipt now says sixteen too." | The receipt's price flips to $16 in sync with the menu, with a coral shake. Kinetic "WRONG". |
| 5 | "Why? The order didn't store a price. It stored a link to the menu item" | X-ray: the receipt flips over into a database row, `orders: id 812 · item_id 42 · (no price)`. A dashed lilac arrow runs to `menu_items: id 42 · Margherita · $16`. Kinetic "LINK". |
| 6 | "and the menu moved." | The menu row's price ticks $16 → $18 → $16 to show it moving, and the arrow pulses each time, dragging the receipt along. |
| 7 | "The fix: copy the price into the order the moment she pays." | A camera-flash snapshot: the order row gains a column, `price_paid $14.00`, locked with a lilac lock. Kinetic "COPY IT". |
| 8 | "A menu price can change. A receipt never should." | Split screen: on top, the menu keeps changing ($16, $18); at the bottom, the receipt stays at $14.00 with the lock. Kinetic "RECEIPT = HISTORY". |
| 9 | "Save this before your next system design interview." | Bookmark save prompt (caption hidden), then the end card: wordmark, tech.katta.cc, "Data modelling", "link in bio", and the receipt in its frame-0 pose (the loop). |

## Colours

The globe palette: coral is the problem (the changed price, WRONG); lilac `#E8D2FF` and periwinkle are the fix (the lock, the arrow); white is neutral text; the background is the site's dark theme.

## Checks before ready

- Prices are consistent ($14 paid, $16 now).
- "an imagined example" appears in small text on the first receipt beat.
- The 24 px clearance around the caption pill holds.
- Nothing that matters sits in the right 150 px or the bottom 350 px.
