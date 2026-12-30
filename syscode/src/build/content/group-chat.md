# Group chat

Build the part of a chat app that stores messages, shows them, and makes the members' phones buzz.

## What it must answer

| Request | Body | Answer |
|---|---|---|
| `POST /rooms` | `{room, members}` | `201` |
| `POST /rooms/{room}/messages` | `{id, from, text}` | `201`, or `403` if `from` is not a member of the room or there is no such room |
| `GET /rooms/{room}/messages?after=N` | | `200` with `{messages}`: a list of `{number, id, from, text}`, oldest first, only messages with a number above `N`, at most 100 of them |

`id` is made by the app, one per message. If the app gets an error or no answer, it sends the same message again with the same `id`.

An open app asks for new messages every second. It remembers the highest `number` it has seen and sends it as `after`; the first time it sends `0`. It never looks back.

Phones buzz through a push company: one call per phone, about 0.1 seconds each. Every member except the sender must get one push for every message, within 60 seconds. The push company throws away a second push that has the same key as an earlier one, whoever it is for.

## Rules

1. A message that was answered with `201` is never lost. Everybody whose app is open gets to see it.
2. A message is shown once, even if the app sent it twice.
3. Everybody sees the messages of a room in the same order. Numbers go up; they may have gaps.
4. A message from somebody who is not a member is not stored, shown or pushed.
5. Every other member gets exactly one push for each message, no more and no less, within 60 seconds of the message.
6. All this stays true when a machine stops in the middle of its work, when a service is away for 10 seconds, when the push company fails now and then, and when a queue delivers a message twice. During those 10 seconds errors are allowed; afterwards nothing may be missing or wrong.

## Size

- 50 million rooms, most with about 5 members, some with 200.
- At the busiest moment there are **400 messages a second** in total. The busiest single room gets 20 of them.
- 95 of 100 messages are accepted within 0.5 seconds, and fewer than 1 in 100 gets an error.

## Contract

Your design is judged only through the three web requests and through what reaches the push company. Nothing else is looked at: not your tables, queues or function names.

**Bodies.** Requests and answers with a body are JSON objects. Extra fields and headers are ignored. An **error** is any answer with status 500 or higher, or no answer. No request is ever answered with another status than the ones listed here (besides errors).

**Texts.** Room names, member names and message ids are 1 to 100 letters, digits, `-` or `_`. A `text` is 1 to 2,000 characters. The judge sends nothing else.

### `POST /rooms`

- Body: `{"room": "...", "members": ["...", ...]}`, 2 to 200 different names.
- `201`.
- The app may send it again with the same body: after an error, at the same moment, or later. The answer is `201` again, or an error; never another status. A room never changes: sending it again takes nothing away from the room, not its members, not its messages and not the numbering.
- The same room with a different list of members is never sent.
- Messages are sent to a room only after it was answered with `201`, and may come at once.

### `POST /rooms/{room}/messages`

- Body: `{"id": "...", "from": "...", "text": "..."}`.
- `201` when the message is stored. From then on every `GET` shows it, also the very next one.
- `403` when `from` is not a member of the room, or there is no such room. Nothing is stored, shown or pushed.
- The same `id` sent again to the same room (after an answer, after an error, or at the same moment) is answered `201` or with an error, and the message is shown once. The same `id` is never sent with another `from` or `text`.

### `GET /rooms/{room}/messages?after=N`

- `200`, body `{"messages": [{"number": 7, "id": "...", "from": "...", "text": "..."}]}`.
- `number` is a whole number above 0, given by your service. In one room it goes up in the order in which messages become visible: once a `GET` showed number 7, no message with a number below 7 appears later.
- Only numbers above `after`, oldest (lowest) first, at most 100. A missing `after` means `0`. When there are more than 100, the answer has the 100 lowest.
- The judge does not ask for a room nobody made.

### Pushes

Your code calls the push company itself, over the internet:

- `POST https://push.example.com/send`
- Body: `{"to": "<member name>", "room": "<room>", "message": "<message id>"}`
- Header `Idempotency-Key: <any text of your choice, at most 200 characters>`. The company remembers the key of every push it delivered and drops a later push with the same key, whoever it is for, and answers it `200`.
- It answers `200`: the push is delivered. It answers `500`: **that push was not delivered**, send it again.
- A call takes about 0.1 seconds.

### When things fail or repeat

- An error is always allowed while a service is away, or when the machine handling the request stops. A wrong answer never is.
- After the failure is over, every message answered with `201` is shown, and every other member gets its push within 60 seconds.
- A queue may deliver a message twice, at the same time or later. It changes no answer, no message and no push.
- Outside the failures of a test, fewer than 1 in 100 requests gets an error, also at 400 messages a second.
