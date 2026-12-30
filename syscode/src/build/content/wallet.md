# Wallet

Build the part of a payment app that keeps money in wallets, moves it, lists what happened and has a receipt sent.

## What it must answer

| Request | Body or query | Answer |
|---|---|---|
| `POST /wallets` | `{wallet, amount}` | `201` |
| `POST /payments` | `{id, from, to, amount}` | `201`, `409` when `from` has not enough money, `404` when a wallet does not exist |
| `GET /wallets/{wallet}` | | `200` with `{balance}`, or `404` when there is no such wallet |
| `GET /wallets/{wallet}/payments?before=P` | | `200` with `{payments}`: a list of `{position, id, from, to, amount}`, newest first, at most 50 |

`id` is made by the app, one per payment. If the app gets an error or no answer, it sends the same payment again with the same `id`.

For every successful payment a receipt company sends one receipt. You call it.

## Rules

1. Money is never made or lost: all balances together are always what the wallets started with.
2. No balance goes below zero, ever, also when many payments leave one wallet at the same moment.
3. A payment id has one outcome, for good. The same `id` sent again gets the same answer and moves no money again.
4. A balance is right the moment a payment was answered.
5. A successful payment is in the lists of both wallets within 10 seconds. A refused payment is in no list.
6. A successful payment gets exactly one receipt within 60 seconds. A refused payment gets none.
7. All this stays true when a machine stops in the middle of its work, when a service is away for 10 seconds, when the receipt company fails now and then, and when a queue delivers a message twice. During those 10 seconds errors are allowed; afterwards nothing may be missing or wrong.

## Size

- 20 million wallets.
- At the busiest moment there are **300 payments a second** in total. The busiest shop receives 30 of them.
- 95 of 100 payments are answered within 0.5 seconds, and fewer than 1 in 100 gets an error.

## Contract

Your design is judged only through the four web requests and through what reaches the receipt company. Nothing else is looked at: not your tables, queues or function names.

**Bodies.** Requests and answers with a body are JSON objects. Extra fields and headers are ignored. An **error** is any answer with status 500 or higher, status 429, or no answer. No request is ever answered with another status than the ones listed here (besides errors).

**Values.** Wallet names and payment ids are 1 to 40 letters, digits, `-` or `_`. Amounts and balances are whole numbers, sent as JSON numbers, never as texts. The judge sends nothing else.

### `POST /wallets`

- Body: `{"wallet": "...", "amount": 100}`: the money it starts with, 0 to 1,000,000,000.
- `201`.
- The app may send it again with the same body: after an error, at the same moment, or later, also after payments. The answer is `201` again, or an error. The start amount counts once: sending it again changes no balance and no list.
- The same wallet is never sent with another amount.
- Payments that name a wallet, and requests to read it, come only after it was answered with `201`, and may come at once.

### `POST /payments`

- Body: `{"id": "...", "from": "...", "to": "...", "amount": 25}`; `amount` is 1 or more, `from` and `to` are two different wallets.
- `201`: the money has moved, the whole amount, out of `from` and into `to`.
- `409`: `from` holds less than `amount`. Nothing moved. Holding exactly `amount` is enough. Payments that arrive at the same moment are decided one after the other, in any order you like: each is answered `201` if the money is still there and `409` if it is not.
- `404`: `from` or `to` does not exist, whatever the money. Nothing moved. Such a wallet is never made later, so a `404` need not be remembered.
- The same `id` sent again (after an answer, after an error, or at the same moment) is answered with the same `201` or `409` as before, or with an error; also when `from` has since received money, or spent it. The same `id` is never sent with another `from`, `to` or `amount`.
- A payment answered only with errors may have happened or not, but never by half. The app sends it again until it gets `201`, `409` or `404`; only in the test of the busiest moment is each payment sent once. Money is never made or lost by it.

### `GET /wallets/{wallet}`

- `200`, body `{"balance": 75}`. It includes every payment answered before this request was sent.
- `404` when there is no such wallet.

### `GET /wallets/{wallet}/payments?before=P`

- `200`, body `{"payments": [{"position": "...", "id": "...", "from": "...", "to": "...", "amount": 25}]}`.
- It holds the successful payments of the wallet, those it paid and those it received. A successful payment is listed for both wallets no later than 10 seconds after its `201`.
- Newest first: if payment A was answered before payment B was sent for the first time, B comes above A. Payments that overlap in time may come in either order.
- `position` is a text of your choice, 1 to 200 letters, digits, `-` or `_`, that stands for this place in this wallet's list. `before=P`, with `P` the `position` of a listed payment, gives only the payments below that one. Without `before` the list starts at the top.
- An answer holds at most 50 payments. An answer with fewer than 50 means there is nothing older. An answer may be empty.
- Reading page by page (the next page asks `before` the last `position` of the page before) shows every payment that was due in the list when the reading began exactly once, also while new payments arrive.
- A wallet nobody made is never asked for.

### Receipts

Your code calls the receipt company itself, over the internet:

- `POST https://receipts.example.com/send`
- Body: `{"payment": "<payment id>", "from": "<wallet>", "to": "<wallet>", "amount": 25}`, `amount` as a number.
- Header `Idempotency-Key: <any text of your choice, at most 200 characters>`. The company remembers the key of every receipt it sent and drops a later receipt with the same key, whatever it says, and answers it `200`.
- It answers `200`: the receipt is sent. It answers `500`: **that receipt was not sent**, send it again. It answers `400` to another address or body, and sends nothing.
- A call takes about 0.1 seconds.
- The receipt may go before or after the payment is answered.

### When things fail or repeat

- An error is always allowed while a service is away, or when the machine handling the request stops. A wrong answer never is.
- After a failure is over, the 10 seconds of the list and the 60 seconds of a receipt are counted from its end, or from the payment's first `201`, whichever is later.
- A queue may deliver a message twice, at the same time or later. It changes no answer, no balance, no list and no receipt.
- Outside the failures of a test, fewer than 1 in 100 requests gets an error, also at 300 payments a second.
