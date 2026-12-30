# Note search

Build a notes service: people write short notes, change and delete them, and search them by words.

## What it must answer

| Request | Body | Answer |
|---|---|---|
| `POST /notes` | `{text, request_id}` | `201` with `{id}` |
| `PUT /notes/{id}` | `{text}` | `200`, or `404` if there is no such note |
| `DELETE /notes/{id}` | | `200`, also for a note that is already gone |
| `GET /notes/{id}` | | `200` with `{text}`, or `404` |
| `GET /search?q=word` | | `200` with `{items: [{id, text}]}`, the notes that hold the word |
| `POST /reindex` | | `200`; builds the search index again from the stored notes |

`request_id` is made by the app, one per press of the button. If the app gets an error or no answer, it sends the same request again.

## Rules

1. The same `request_id` never makes a second note.
2. A note is findable within 5 seconds of its `201`, and a change within 5 seconds of its `200`, with its new text only.
3. A deleted note is not found any more, and an old text does not come back: not when work comes late, twice or out of order.
4. Notes are never lost. The search index may be: after `POST /reindex` everything is findable again within 60 seconds.
5. When a machine stops, a service is away for 10 seconds or a queue repeats a message, errors are allowed during the trouble. A wrong answer never is: a search that cannot be done is an error, not an empty list. 60 seconds after the trouble everything is right again.
6. A request that was answered with an error may have been done or not.

## Size

- 1 million notes, 20 searches a second at the busiest moment.
- 95 of 100 searches are answered within 0.5 seconds.

## Contract

Your design is judged only through these web requests. Bodies are JSON objects. A note's text is at most 2,000 characters; `q` is one word of letters and digits.
