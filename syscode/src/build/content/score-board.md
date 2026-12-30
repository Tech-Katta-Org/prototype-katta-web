# Score board

Build the score board of a game: the game's app reports the points a player made, and everybody can look at a player's total and at the ten best.

## What it must answer

| Request | Body | Answer |
|---|---|---|
| `POST /scores` | `{id, player, points}` | `201` with `{total}`, or `400` for a bad body |
| `GET /players/{player}` | | `200` with `{player, total}`, or `404` for a player without any score |
| `GET /top` | | `200` with `{top}`: a list of `{player, total}` |

A player's **total** is the sum of the points of all scores of that player, each score counted once.

## Rules

1. A score answered `201` is never lost and never counted twice.
2. One `id` is one score. Sent again, at any later time or at the same moment, it is answered `201` and counted once.
3. A player's total is right at once: right after a `201`, `GET /players/{player}` includes that score.
4. `GET /top` gives the 10 best players, the highest total first, equal totals by player name. It may be up to 5 seconds old.

## Size

- About **100,000 players** have a score.
- At the busiest moment there are every second: **200 scores** (**50** of them for one famous player), **2,000** `GET /top` and **300** `GET /players/{player}`.
- 95 of 100 `GET`s are answered within 0.5 seconds, 95 of 100 scores within 1 second. Fewer than 1 request in 100 gets an error.

## Contract

Your design is judged only through the three web requests. Nothing else is looked at: not your tables, queues or function names. The application starts empty.

**Bodies.** Requests and answers with a body are JSON objects. Extra fields and headers are ignored. An **error** is any answer with status 500 or higher, status 429, or no answer. No request is ever answered with another status than the ones listed here (besides errors).

**Values.** `id` is a text of 1 to 60 letters, digits, `-` or `_`. `player` is a text of 1 to 40 such characters. `points` is a whole number from 1 to 1000. Names are ordered character by character.

**`POST /scores`.**
- `201`, body `{"total": 1234}`: the score is counted. `total` is the player's total with this score in it (and with any counted by then).
- `400`: the body is not a JSON object, a field is missing, `id` or `player` is not a text or is empty, or `points` is not a whole number from 1 to 1000. Nothing is counted.
- If the app gets an error or no answer, it sends the same request again until it is answered. An `id` is never sent with another body.

**`GET /top`.** `{"top": [{"player": "ann", "total": 900}, {"player": "bob", "total": 700}]}`: at most 10 entries, fewer while fewer players have a score, no player twice. Every score answered `201` more than 5 seconds before you were asked is in it.

## When things fail or repeat

- A machine may stop in the middle of its work, and a queue or topic may deliver a message twice.
- A database may be away, or change over to another machine, for some seconds. You may answer errors then, and the top list may be older, but no score may be lost or counted twice.
- A cache may be emptied or be away. Nothing may be lost or wrong because of it, and requests must still be answered (they may be slower).
- One availability zone may be lost. Errors are allowed while things move over.
- Two minutes after a failure began, everything works again. 5 seconds after that, the top list is up to date.
