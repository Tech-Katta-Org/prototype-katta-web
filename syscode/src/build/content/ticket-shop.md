# Ticket shop

Build the part of a ticket shop that holds a seat, takes the money, and hands out the ticket.

## What it must answer

| Request | Body | Answer |
|---|---|---|
| `POST /holds` | `{id, show, seat, customer}` | `201`, or `409` when the seat is sold or held by another hold |
| `POST /orders` | `{id, hold, card}` | `201` bought, `402` card refused, `410` the hold is over or unknown |
| `GET /shows/{show}/seats` | | `200` with `{seats}`: a list of `{seat}`, the seats that are taken (sold or held) |
| `GET /orders/{id}/ticket` | | `200` with `{url}`, or `404` while there is no ticket |

A customer first holds a seat, then pays the hold. A hold lasts exactly 5 minutes; then the seat is free again without anybody doing anything.

A payment company takes the money. After a sale a mail company mails the customer, and the hall is told that the seat is sold. You call all three.

## Rules

1. A seat has one owner: it is never sold twice, and never held by two holds at once.
2. Nobody who was refused is left charged. Nobody who is charged is left without the seat.
3. One id has one outcome, for good. The same hold or order sent again gets the same answer, holds the seat no longer and charges no second time.
4. Every bought ticket is mailed exactly once and entered in the hall's list exactly once, each within 60 seconds. One company being down never delays the other.
5. All this stays true when a machine stops in the middle of its work, when a service is away for 10 seconds, when a company fails now and then, and when a queue or topic delivers a message twice. Afterwards nothing may be missing or wrong.

## Size

- At the busiest moment there are **300 requests a second** in total.
- When a sale starts, **100 customers ask for the same 10 seats at the same moment**.
- A show has at most 1,000 seats.
- 95 of 100 holds are answered within 0.5 seconds, so are 95 of 100 seat lists; 95 of 100 orders are answered within 1 second. Fewer than 1 request in 100 gets an error.

## Contract

Your design is judged only through the four web requests, through the links it hands out and through what reaches the three companies. Nothing else is looked at: not your tables, queues or function names.

**Bodies.** Requests and answers with a body are JSON objects. Extra fields and headers are ignored. An **error** is any answer with status 500 or higher, status 429, or no answer. No request is ever answered with another status than the ones listed here (besides errors).

**Values.** Ids, show names, seat names, customer names and cards are 1 to 60 letters, digits, `-` or `_`. Every show and seat name exists: nothing is created first. Hold ids and order ids are two different kinds: the same text may be used for both. The judge sends nothing else.

**Sending again.** If the app gets an error or no answer to a `POST`, it sends the same request again with the same `id` until it gets one of the answers above. It may also send it again after an answer, or at the same moment. An `id` is never sent with another body.

### `POST /holds`

- Body: `{"id": "...", "show": "...", "seat": "...", "customer": "..."}`.
- `201`: the seat of that show is now held by this hold.
- `409`: the seat is sold, or another hold has it (also a hold of the same customer). This hold holds nothing, now or later.
- The same `id` sent again gets the same `201` or `409` (or an error), for good: a `201` stays `201` after the hold is over or bought, a `409` stays `409` after the seat became free. Sending it again never makes the hold last longer and never holds the seat again.
- **The 5 minutes** begin at some moment between the first time this `id` was sent and its first `201`. So the seat is certainly still held 299 seconds after the hold was first sent, and certainly free 301 seconds after its first `201` (but see "An order that is still running").
- Holds of the same seat sent at the same moment: one gets `201`, the others `409`.

### `POST /orders`

- Body: `{"id": "...", "hold": "...", "card": "..."}`: pay the hold `hold` with this card. Every seat costs 500.
- `201`: the card was charged 500, once, and the seat is sold to the hold's customer, for good.
- `402`: the payment company refused the card. Nothing was charged. The hold stays as it was, with the same end; the customer may pay it with a new order `id`.
- `410`: the hold is over, or there is no such hold, or it was refused with `409`, or it is already bought by another order. The customer keeps no money of theirs in the shop: nothing is charged, or it was given back before the answer.
- The same `id` sent again gets the same `201`, `402` or `410` (or an error), for good.
- **In time or over:** an order first sent less than 299 seconds after the hold was first sent is in time. An order first sent more than 301 seconds after the hold's first `201` gets `410`. In between, either way is right.
- Different order ids for one hold at the same moment: at most one gets `201`; the others get `410`, or `402` if their card is refused.

**An order that is still running.** An order that is in time, but not yet answered when the 5 minutes end (the payment company is slow, or earlier tries only got errors), may end in either of two ways:
- `201`: the seat is this customer's. Then no other hold of the seat was answered `201` since the hold began.
- `410`: the money, if it was taken, is given back before the answer.

So while such an order runs, you may keep the seat for it, and answer other holds `409`; or you may give the seat to another hold, and answer the late order `410`. A hold that was answered `201` can always be paid in its 5 minutes: its order is never refused because somebody else got the seat.

### `GET /shows/{show}/seats`

- `200`, body `{"seats": [{"seat": "A1"}, {"seat": "A7"}]}`: each taken seat of the show once, in any order. A show nobody asked for has `[]`.
- The list may be up to 5 seconds old: a seat is in it from 5 seconds after the `201` of its hold, and stays while the hold lasts or once it is sold. It is gone from 5 seconds after it became free. While an order is still running past the 5 minutes, either is right.

### `GET /orders/{id}/ticket`

- `200`, body `{"url": "https://..."}`: a link to the ticket file of a bought order. `404` when the order is not bought (refused, over, unknown) or its ticket is not ready yet. A ticket is ready no later than 30 seconds after the order's `201`, and then stays.
- The link is fetched with a plain `GET`, without signing in and without extra headers, and answers `200` with the file. It opens **for at least 5 minutes** after the answer that gave it, and **no longer 15 minutes after it**. Asking again gives a link that works.
- What allows the reading stands behind the `?` of the link: the same address without the `?` and what follows it does not give the file.
- The file is a JSON object: `{"order": "<order id>", "show": "...", "seat": "...", "customer": "..."}`.

### The payment company

Your code calls it itself, over the internet.

- `POST https://pay.example.com/charge`, body `{"order": "<order id>", "card": "<card of the order>", "amount": 500}`, `amount` as a number.
- Header `Idempotency-Key: <any text of your choice, at most 200 characters>`. The company remembers the key of every charge it made or refused. A later call with that key, whatever it says, charges nothing and gets the first answer again.
- It answers `200`: the money is taken. `402`: the card is refused, nothing is taken, final for that key. `500`: **nothing happened**, ask again (the key is not remembered). `400` to another address or body, and nothing happens.
- A call usually takes 0.1 seconds. Now and then a bank is slow and a charge takes up to 8 seconds; the money is taken even if you stop waiting.
- `POST https://pay.example.com/refund`, body `{"order": "<order id>"}`: gives back all money taken for this order. It answers `200`, also when there is nothing (left) to give back, or `500`: nothing happened.
- For one order the company may make **at most one charge**, ever.

### The mail company and the hall

- Mail: `POST https://mail.example.com/send`, body `{"order": "<order id>", "to": "<customer>", "show": "...", "seat": "..."}`.
- Hall: `POST https://hall.example.com/sold`, body `{"order": "<order id>", "show": "...", "seat": "..."}`.
- Both take the header `Idempotency-Key` (at most 200 characters): each remembers the keys of what it accepted and drops a later call with the same key, answering `200`.
- `200`: accepted. `500`: **nothing arrived**, send it again. `400` to another address or body.
- Every bought order is mailed once and entered in the hall's list once, each within 60 seconds of the order's `201`. A refused or over order gets neither.
- A company that fails now and then answers `500` to at most 3 calls of one kind for one order. Mail and hall then have 2 minutes instead of 60 seconds.
- A company may be **down for up to 5 minutes**: every call to it answers `500`. This changes no answer of yours and does not delay the other company. What it missed reaches it within 60 seconds after it is back.
- A call takes about 0.1 seconds.

### When things fail or repeat

- An error is always allowed while a service is away, while the payment company fails, or when the machine handling the request stops. A wrong answer never is.
- After a failure is over, the 60 seconds of mail and hall, the 30 seconds of the ticket and the 5 seconds of the seat list are counted from its end, or from the order's or hold's `201`, whichever is later.
- A queue or topic may deliver a message twice, at the same time or later. It changes no answer, no seat, no money, no mail and no hall entry.
- Outside the failures of a test, fewer than 1 in 100 requests gets an error, also at 300 requests a second.
