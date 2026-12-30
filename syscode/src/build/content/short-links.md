# Short links

Build a service that turns long addresses into short ones, like the links people paste in messages.

## What it must answer

| Request | Body | Answer |
|---|---|---|
| `POST /links` | `{url, request_id}` | `201` with `{code}`, a code of 4 to 10 letters or digits |
| `GET /{code}` | | `302` with `{url}`, or `404` if there is no such code |
| `GET /links/{code}/stats` | | `200` with `{opens}`, how often the link was opened |

`request_id` is made by the app, one per press of the button. If the app gets an error or no answer, it sends the same request again with the same `request_id`.

## Rules

1. A code belongs to one link, forever. Two links never share a code.
2. The same `request_id` always gives the same code, even if it arrives twice at the same moment. It never makes a second link.
3. Two people who shorten the same address get two different codes, because each has their own count.
4. Once a code was answered, it works at once and always opens the right address.
5. Every open that was answered with `302` is counted exactly once, and shows up in the stats within 60 seconds. An open that ended in an error may be counted or not.
6. All this stays true when a machine stops in the middle of its work, when a service is away for 10 seconds, and when a queue delivers a message twice. During those 10 seconds errors are allowed; afterwards nothing may be missing or wrong.

## Size

- 100 million links are kept.
- At the busiest moment there are **2,000 opens a second**, and almost all of them can be for **one** famous link.
- New links: 50 a second.
- 95 of 100 opens are answered within 0.3 seconds, and fewer than 1 in 100 gets an error.

## Contract

Your design is judged only through these three web requests. Nothing else is looked at: not your tables, queues or function names.

**Bodies.** Requests and answers with a body are JSON objects. Extra fields and headers are ignored. An **error** is any answer with status 500 or higher, or no answer.

### `POST /links`

- Body: `{"url": "https://...", "request_id": "..."}`, both non-empty texts of at most 2,000 characters.
- `201`, body `{"code": "..."}`: the code matches `[A-Za-z0-9]{4,10}`. Codes are case-sensitive.
- The same `request_id` sent again (after an answer, after an error, or at the same moment) is answered `201` with the same `code`, or with an error. All `201` answers for one `request_id` carry one code.
- Different `request_id`s get different codes, also for the same `url`.
- A body without these two fields may be answered `400`. The judge does not send one.

### `GET /{code}`

- `302`, body `{"url": "..."}`: exactly the text sent in `POST /links`. A `Location` header with the same address is what a browser would follow; the judge reads the body.
- `404` for a code that no `POST /links` made. A code that was answered with `201` never gets `404`, not even in the next moment.

### `GET /links/{code}/stats`

- `200`, body `{"opens": n}`, `n` a whole number, `0` for a link nobody opened.
- `404` for a code that no `POST /links` made.
- Asked 60 seconds or more after the last open: `n` is at least the number of `302` answers for this code, and at most the number of `GET /{code}` requests sent for it. So a `302` is counted once, and a request that ended in an error may be counted once or not at all.
- The number never goes down.

### When things fail or repeat

- An error is always allowed while a service is away, or when the machine handling the request stops. A wrong answer never is: no false `404`, no other person's address, no second code, no `302` that is not counted.
- After the failure is over, every code answered before or during it still opens the right address, and the count obeys the rule above within 60 seconds.
- A queue may deliver a message twice, at the same time or later. It changes no answer and no count.
- Outside the failures of a test, fewer than 1 in 100 requests gets an error, also at 2,000 opens a second for one link.
