# Hotel rooms

Build the booking system of a hotel chain: the app books a room for some nights, cancels a booking, shows a booking, and shows which rooms of a hotel are still free.

Every hotel has the rooms **1 to 40**. A stay is given by two dates: `from` is the first night, `to` is the day of leaving. The night that starts on `to` is **not** part of the stay. A stay has 1 to 14 nights.

## What it must answer

| Request | Body | Answer |
|---|---|---|
| `POST /bookings` | `{id, hotel, room, from, to}` | `201` with `{id}`, or `409` with `{}`, or `400` for a bad body |
| `DELETE /bookings/{id}` | | `204`, or `404` for an id that was never booked |
| `GET /bookings/{id}` | | `200` with `{id, hotel, room, from, to}`, or `404` |
| `GET /hotels/{hotel}/free?from=&to=` | | `200` with `{free}`, or `400` for bad dates |

A booking **stands** from the moment it is made until it is cancelled. It holds its room on each of its nights.

## Rules

1. No night of a room is ever sold twice: two bookings that stand never share a night in the same room of the same hotel, also when they are sent at the same moment.
2. A booking answered `201` is never lost.
3. `GET /bookings/{id}` is right at once: right after a `201` it shows the booking, and right after a `204` it answers `404`.
4. After a `204` the nights of that booking are free: they can be booked again at once.
5. `409` for a booking is right only if one of its nights in that room is held by another booking that stands, or by one that is being sent or cancelled at that moment, or if this id was cancelled. No night stays blocked by work that was left half done for more than 60 seconds.
6. The free list may be up to 5 seconds old.

## Size

- There are **5,000 hotels** and **1,000,000 bookings**.
- At the busiest moment there are every second: **100 bookings** (**30** of them for one famous hotel, many of them for the same rooms and nights), **20 cancellations**, **1,500** `GET` free and **200** `GET /bookings/{id}`.
- 95 of 100 `GET`s are answered within 0.5 seconds, 95 of 100 other requests within 1 second. Fewer than 1 request in 100 gets an error.

## Contract

Your design is judged only through the four web requests. Nothing else is looked at: not your tables, queues or function names. The application starts empty.

**Bodies.** Requests and answers with a body are JSON objects. Extra fields and headers are ignored. An **error** is any answer with status 500 or higher, status 429, or no answer. No request is ever answered with another status than the ones listed here (besides errors).

**Values.** `id` is a text of 1 to 60 letters, digits, `-` or `_`; `hotel` is such a text of 1 to 40 characters. `room` is a whole number from 1 to 40. `from` and `to` are dates written `YYYY-MM-DD`, from `2030-01-01` to `2032-12-31`, with `to` 1 to 14 days after `from`.

**`POST /bookings`.**
- `201`, body `{"id": "..."}`: the booking stands.
- `409`, body `{}`: nothing is booked.
- `400`: the body is not a JSON object, a field is missing, or a value is not as described above. Nothing is booked.
- The same `id` sent again while its booking stands is answered `201` and changes nothing.
- After a `409` the same `id` may be sent again. It is then answered `201` or `409` as things stand at that time.
- After its booking was cancelled, the `id` is answered `409`. A late repeat never brings a booking back.
- An `id` is never sent with another body.

**`DELETE /bookings/{id}`.** `204`: the booking is cancelled. Sent again: `204`. An `id` that was never booked: `404`.

**`GET /bookings/{id}`.** `200` with the booking while it stands; `404` if it was never booked or is cancelled.

**`GET /hotels/{hotel}/free`.** `{"free": [1, 2, 5]}`: the numbers of the rooms that are free on **all** the nights from `from` up to `to`, in rising order. A hotel nobody has booked has all 40. `from` and `to` follow the same rules as in a booking; otherwise `400`.

## When things fail or repeat

- If the app gets an error or no answer, it sends the same request again. A guest may also close the app: then a request that was never answered is not sent again.
- Now and then a call takes much longer than usual. A machine may stop in the middle of its work, and a queue or topic may deliver a message twice.
- A database may be away, or change over to another machine, for some seconds. You may answer errors then, and the free list may be older, but no booking may be lost and no night sold twice.
- A cache may be emptied or be away. Nothing may be lost or wrong because of it, and requests must still be answered (they may be slower).
- One availability zone may be lost. Errors are allowed while things move over.
- Two minutes after a failure began, everything works again. 5 seconds after that, the free list is up to date.
