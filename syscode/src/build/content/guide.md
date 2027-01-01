# How to draw a design

A design is one text file (YAML or JSON) with three parts: **boxes** (the services you use), **arrows** (which
function may use which box) and **steps** (what each function does, in order). We build exactly what you drew on a copy
of the cloud, with its real limits, and send customers to it. We add nothing you left out. What a project can't be made
without (memory, timeout and so on) is listed in the result as "filled in".

```yaml
boxes:
  Notes:   {type: dynamodb}
  ToMail:  {type: sqs}
  AddNote: {type: lambda, starts: POST /notes}
  Mailer:  {type: lambda, starts: ToMail}
arrows:
  AddNote: [Notes, ToMail]
steps:
  AddNote:
    - save: {box: Notes, key: $id, fields: {text: $text}}
    - send: {box: ToMail, fields: {note: $id}}
    - answer: 201
  Mailer:
    - read: {box: Notes, key: $note, as: n}
```


## Boxes

| Type | What it is | Settings |
|---|---|---|
| `lambda` | a function; as many copies as needed, up to 1,000 | `starts`: `METHOD /path` (`{name}` in a path is a value), or the name of a queue, topic or files box. `timeout` in seconds (10; a web function at most 29), `memory` 128, 256, 512 or 1024 (256), `copies`: at most this many at once |
| `dynamodb` | a table; every record has a text key | `sort: text` or `number`: many records under one key, in order. `split: N` (2 to 100): a counter kept in N parts, used with `add` and `read_total` only. `own_key: true`: encrypted with a key of its own; the arrows give the right to use it |
| `document_database` | a DocumentDB cluster; every record is a document with a text key. Takes `read`, `save`, `change`, `delete`, `add`, `take`, `read_total` (no `sort`, `split` or `together`). A read without `newest` may come from a replica and be a moment old | `instance`: `db.t4g.medium` or `db.r6g.large`, `replicas` 0 to 2 (1). Paid per instance all month |
| `search` | an OpenSearch domain: finds records by the words in them. Takes `read`, `save`, `delete` (by `key`) and `find`. A written record is found about a second later. Filled only by your functions, so keep the real copy in a table | `instance`: `t3.small.search` (the default), `m7g.medium.search` or `r7g.large.search`; `nodes`: 1 (the default) or 3, in three zones. Paid per node all month |
| `wide_column` | a Keyspaces (Cassandra) table; records under a text key. Takes `read`, `save`, `change`, `delete`, `add`, `read_total` (no `sort`, `take` or `together`; `add` without `as`). A read without `newest` may be a moment old | `split` 2 to 100 for a busy counter: one partition takes 1,000 writes a second. Paid per request |
| `sqs` | a queue; its function gets one message at a time per copy | `hide_seconds`: how long a message is hidden while a copy works on it (30). `after_tries: N, then: OtherQueue`: where a message goes after N failed tries. `own_key: true`: encrypted with a key of its own; the arrows give the right to use it |
| `server` | an app on containers that are always on (ECS with Fargate), with the same steps as a function | `starts` as for a function (a web address, or a queue it reads all the time). `tasks`: how many copies of the machine (2). `cpu` 256 to 4096, where 1024 is one processor (512). `memory` in MB, in the sizes AWS offers for that cpu (1024). `processes` in a task (2) and `threads` in a process (16). `runs_on: OtherServer`: this address is served by that server's tasks, so it has no sizes of its own. `instances: true` runs it on EC2 machines instead: `tasks` counts them, `size` (`t3.small`) replaces `cpu` and `memory`; a lost one takes minutes to replace |
| `load_balancer` | the one public address in front of the web servers; needed as soon as a server starts on a web address | `idle_timeout` in seconds (60), `algorithm`: `round_robin` or `least_outstanding_requests`. `network: true` makes it a network load balancer: it passes connections on unread, so all addresses go to the same tasks (`runs_on`) and the two settings before don't apply |
| `sns` | a topic; every queue and function that listens gets its own copy of each message | none |
| `s3` | files, each under a key | `own_key: true`: encrypted with a key of its own; the arrows give the right to use it |
| `event_bus` | passes each message on to the queues, topics and functions its arrows name, each only if it fits the arrow's filter | none |
| `schedule` | a clock that starts a function again and again | `every_minutes` (5) |
| `workflow` | runs functions one after the other, in the order its arrow names them: `Order: [Charge, Ship]`. Each says `starts: Order` and gets the fields sent; a step of another function starts it with `send`. The next runs only when the one before ended well | `tries`: how often a failing function is tried (1), after 1 s and then double. `then: Queue`: where the fields go when it gives up. Every `send` is one more run |
| `sql_database` | a PostgreSQL database; steps name a `table` and columns | `tables`, `engine`: `postgres`, `aurora` or `dsql` (Aurora DSQL: paid by use, no machines to choose, so no `size`, `multi_az` or `replicas`; a write that clashes with another fails, see `if_fails`), `size`, `multi_az`, `replicas` |
| `cache` | a store in memory on its own machines: `read`, `save`, `delete`, `add` | `size`, `copies`, `policy`; `keeps_data: true` makes it MemoryDB, which keeps every answered write when machines are lost (2 copies, a `db.` size) |
| `delivery` | gathers the messages sent to it and writes them as files into the files box its arrow names, one line each, under the box's name. For records to keep and look through later, not for work that must be done soon | `every_seconds`: how long it gathers before it writes (60) |
| `mail` | sends mail (SES) from a domain of the box's name, with the step `mail` | none |
| `text_messages` | sends text messages to phones, with the step `sms`; one a second to one number | none |
| `cdn` | a cache in front of the web address, a load balancer and files boxes, in several places near your customers | `keep_errors_for` (10): seconds a server error or a 404 is kept; each of its arrows has settings of its own, see below |
| `stream` | a log of messages; its function gets them in batches, in the order sent for each `order_by` key | `shards` (1): each takes 1,000 messages a second. `batch`: most messages in one run (10). `after_tries: N, then: Queue`: a batch that keeps failing is noted in that queue; without it, it blocks its shard for a day |

A files box takes `save`, `read`, `delete` (by `key`, no `sort`) and `link`. A function that says `starts: BoxName`
runs once for each new file, with its key in `$key`. An arrow to a files box lets a function save, read, delete and
make links there. Don't let a function save into the box that starts it: that goes round and round.

A server's tasks stay up when nobody calls: you pay for them all month. They share no memory, and one that dies is
replaced after about half a minute. All tasks together may use 64 processors. A task needs processor time for every
request and call, so few or small tasks get slow when many customers come.

An **arrow** is a permission: a function without an arrow to a box is refused by that box. A queue's own function may
take messages from it without an arrow.

A bus reaches a function that says `starts: BusName`, and a queue or topic through an arrow from the bus. An arrow from
a bus may have a filter on the message's fields: `Orders: [Audit, {to: Vip, only: {total: [{numeric: [">", 100]}]}}]`.
The words are exact values, `numeric`, `prefix`, `suffix`, `anything-but` and `exists`. A schedule's function says
`starts: ScheduleName` and gets no values but `$message_id`. A stream's function says `starts: StreamName` and runs its
steps once for each message of a batch; if one fails, the whole batch is given again.

With a `cdn` box, customers reach your application through it, over HTTPS. Each of its arrows says which paths go
where: `Front: [{to: web, path: /*}, {to: Pictures, path: /pictures/*, keep_for: 3600}]`. `to` is `web` (your web
functions), your `load_balancer` box (spoken to over HTTP) or a files box. `keep_for` is how many seconds a place keeps a copy and answers from it without asking
(0: never). The copy belongs to the path, and also to the `?query` or the cookies only if `key: [query, cookies]`
names them; the web functions get everything either way. A files box is read through the cache with the whole path as
its key (`pictures/cat.png`); add `private: true` and only links from `link` (`for: download`) get through. A server's error
(5xx) and a 404 are kept 10 seconds, also where `keep_for` is 0, so a customer who tries again may get the same answer
though the application would now give another; the box's `keep_errors_for: 0` sends every try on. A change does not reach the copies by itself: an arrow from a function to the `cdn` box lets it
`forget_copy`, which takes a few seconds to reach every place.

A topic reaches a function that says `starts: TopicName`. It reaches a queue through an arrow from the topic to the
queue: `News: [ToMail]`.

The `tables` of a `sql_database`, each with its columns (`text` or `number`) and its key of one or two columns; `unique` and `index`
are lists of columns, or of lists of columns. In the steps, `key` is the first column of the key and `sort` the second. A `size` is
AWS's own name: `db.t4g.medium`, `cache.t4g.small`, and for `instances` `t3.small`:

    tables:
      visits: {columns: {id: text, shop: text, day: text, number: number}, key: id, index: [[shop, day]]}
      seats:  {columns: {shop: text, seat: text, visit: text}, key: [shop, seat], unique: [visit]}

## Values

`$name` is a value of this request: from the body, the path, the `?query`, the message, or a step's `as`.
`$record.field` is a field of a record. `$now` is the time in milliseconds. `$message_id` (queue and topic functions)
is the queue's or topic's own number of a message, the same if it is delivered again. `'{a}-{b}'` makes one text of several values, `'{now}-{id}'` too. So does `'{record.field}-{b}'` with a field of a record.
Anything else is plain text or a number. A value nobody set is `null`; a key that is `null` makes the step fail.

## Steps

| Step | What it does |
|---|---|
| `read: {box, key, sort, as, newest: true, remember: 60}` | one record, `null` if none. Without `newest` it can be a moment old. `remember` keeps a found record that many seconds in the copy's memory, also one read from a cache |
| `read_many: {box, key, as, after, before, limit, newest_first, newest}` | records under one key of a sorted table, in order, `sort` above `after` or below `before`, or between the two (neither end is included); 100 if no `limit`. On a database also `in_order_of: column`: in the order of that column (`newest_first`: highest first), equal ones by the key's second column, rising (texts character by character) |
| `save: {box, key, sort, fields, only_if_new: true}` | writes a whole record; `if_exists: [steps]` next to it. Into a cache also `forget_after: 60`: the record is gone after that many seconds (without it, it stays). With a table's key of two columns, `key` is the first and `sort` the second, and `fields` holds the other columns |
| `change: {box, key, sort, fields, only_if: {field: value}}` | changes some fields; `if_not: [steps]` next to it |
| `delete: {box, key, sort}` | removes a record |
| `take: {box, key, sort, field, amount}` | takes `amount` from a number only if at least that much is there, so it never goes below zero; `if_not: [steps]` next to it |
| `add: {box, key, sort, field, by: 1, as}` | adds to a number safely, starting from 0 if there is no record yet; `as` gives the new number (not with `split`) |
| `read_total: {box, key, field, as, newest}` | the sum of a split counter |
| `together: [save, change, add, take, delete]` | 2 to 100 writes, all or none. `if_exists` and `if_not` next to `together`; when both are true, only `if_exists` runs. A clash with another writer is tried again up to 8 times; one that stays is an error, see `if_fails`. `for_each: {list, as, do: [writes]}` in the list gives its writes once for each item, all in the same `together`; more than 100 writes is a failed step, and none at all does nothing |
| `send: {box, fields, order_by}` | a message to a queue, a topic, a bus, a stream, a workflow or a delivery. A stream needs `order_by: $value`: messages with the same value stay in order |
| `later: {box, fields, in: 300, name: $id}` | a message that reaches a queue after `in` seconds (up to 30 days), as soon as up to a minute late. A `name` works once: the second time is an error, or runs `if_exists`. Without `name` every `later` is one more message |
| `mail: {box, to, subject, text}` | one mail to one address. Sent again when the step runs again |
| `sms: {box, to, text}` | one text message to a number written like `+15550100100` |
| `link: {box, key, for: upload, as: url, seconds: 300}` | an address for one file of a files box, which a customer uploads to (`PUT`) or, with `for: download`, reads from (`GET`). The file does not pass through the function. Anyone with the address can use it until it expires, and an upload replaces what was there |
| `find: {box, text, as, limit}` | the records of a `search` box that hold a word of `text`, as a list, each with its `id` and fields (50 if no `limit`). A search that can't be done is a failed step, not an empty list |
| `forget_copy: {box, path}` | tells a `cdn` box to drop its copies of one path (`/notes/{id}`; `*` at the end for all that start so). The path is as customers ask it |
| `when: {value, is: x, do: [...], else: [...]}` | also `is_not`, `in: $list`, `not_in: $list`; to check what was sent, `is_whole: [1, 1000]` (a whole number in this range) `is_text: 60` (a text of 1 to 60 characters) and `is_name: 60` (a text of 1 to 60 letters `a`-`z`, `A`-`Z`, digits, `-` and `_`). One of `do` and `else` may be left out |
| `for_each: {list, as, do}` | one after the other |
| `repeat: {times: 5, do}` | inside: `again: true` waits a short random moment and starts the next round, `leave: true` goes on after the loop. **Without `leave` or an answer all rounds run** |
| `sum: {as, of: [$a, 1]}` | adds numbers |
| `days: {from: $from, to: $to, most: 14, earliest: 2030-01-01, latest: 2032-12-31, as: nights}` | the dates from `from` up to, not including, `to`, as `YYYY-MM-DD` texts. `null` when one of the two is not a real date written like that, `to` is not after `from`, there are more than `most` (100 if not said), or one lies before `earliest` or after `latest` (`to` may be `latest`). The last three may be left out |
| `numbers: {from: 1, to: 40, except: $taken, field: room, as: free}` | the whole numbers from `from` to `to`, both included, in rising order, without those in the `except` list; with `field` that list holds records, and this field of each is left out. At most 1,000 numbers |
| `make_code: {as, length, from}` | letters and digits: random, or with `from` always the same code for the same value |
| `make_list: {from: $records, each: r, as, fields: {id: $r.id}}` | a list for an answer; a record's key is `$r.id`, its order `$r.sort`; a database's row also has its own columns |
| `call: {to: address, body: {...}, same_key, wait, as, status_as}` | a POST with JSON to an outside company; `same_key` is sent as `Idempotency-Key`; `wait` is the most seconds to wait for an answer; no `wait`, no time limit. An answer of 400 or more, or none, is a failed step. With `status_as: name` an answer of any status is not a failure: `$name` is its number (`when: {value: $name, is: 402, ...}`); no answer still fails |
| `answer: 200` with `body: {...}` next to it | answers and ends the function (web functions) |
| `stop: true` | ends the function, the message counts as done (queue and topic functions) |
| `fail: true` | ends the function with an error: a web request gets 500, a message comes back |

Next to any step, `if_fails: [steps]` runs when the step fails (a clash, a service away); without it a failed step ends
the function with an error. `if_fails: []` ignores the failure. After `if_exists`, `if_not` or `if_fails` the function
goes on with the next step, unless those steps answered or stopped.

```yaml
- save: {box: Notes, key: $id, only_if_new: true, fields: {text: $text}}
  if_exists: [{answer: 409}]
```

On a `search` box, `save` and `delete` may have `version: $n`, a number that grows with every change of the
record (such as the `$now` stored with it). A write whose version is not higher than the stored one is silently left
out, so work that comes late or twice changes nothing; a `delete` with a version leaves a hidden marker that holds it.

## Code instead of steps

A function or server box may have a file under `code:` instead of `steps:`. It is Python, with one handler for each
address or message it serves, and it runs as written: `while`, classes, generators and the standard library work as in
Python. The box then needs no `starts`; its addresses are the handlers'.

```yaml
code:
  Api: |
    @router.post("/notes/{note_id}", status_code=201)
    def write(note_id, text):
        if not is_text(text, 1, 200):
            fail(400, "invalid_text")
        if not Notes.save(note_id, {"text": text}, only_if_new=True):
            fail(409, "exists")
        return {"note_id": note_id}
```

- A handler's names are values of the path, the body or the `?query`; write `from_` for a field called `from`. A usual
  value (`most=10`) counts when the field was not sent; a field sent as `null` is `None`.
- A box is used by its name: `Notes.read(key, newest=True)` gives a record or `None`; `save(..., only_if_new=True)`,
  `change(..., only_if={...})`, `take` and `later` say whether they were done; `read_many`, `add`, `find` and `link`
  give their result.
- `together(...)` takes writes, or lists of them, written right inside it. A write made before is already done.
- A record from a box has its fields both ways, `card.left` and `card["left"]`. A field it lacks is an error, as in
  Python; `card.get("left")` gives `None`. A dict of your own has only the brackets.
- `@on_message`, `@on_timer` and `@on_file` mark the handler of a queue, a clock and a files box; the arrow from that
  box to this one starts it.
- `fail(status, code)` answers an error and ends the handler; `except Exception` does not catch it. Any other error is
  a 500, or the message comes back.
- Python's own words are Python's: `int("x")` raises `ValueError` (`whole("x")` gives `None`) and `round(2.5)` is 2.
- A name outside the functions is kept from one request to the next only by the same handler in the same copy.
- There are no threads, no `asyncio`, no network and no libraries of the services: the boxes and `call` are the way
  out.

## Formulas

In a step, a text that starts with `= ` is worked out: `"= $stock.left - $count"`. It knows the same words as code
does. `set: {name: "= ..."}` gives values a name.

## Traps

- A path with `{...}` needs quotes: `starts: "GET /{code}"`.
- A record's key and order are stored as `id` and `sort`, so your own fields need other names.
- **How to test "not found":** `when: {value: $record, is: null, do: [{answer: 404}]}`. `remember` keeps found records
  only.
- `if_exists`, `if_not` and `if_fails` stand next to the step (or next to `together`), never inside it.
- A copy kept by a `cdn` box answers without your function running: nothing is counted, and it may be old or meant
  for somebody else.
- A queue tries a message again when its function failed or took too long, and can deliver one twice. Messages may
  come out of order. A function can stop at any moment.
- A topic's copy can arrive twice and out of order. A function started by a topic is tried 3 times when it fails,
  then the message is lost; put a queue between them to keep it.
- A bus and a stream can deliver a message twice; a bus keeps no order.
- A search index is a copy. It can be lost or behind: keep the records elsewhere and have a way to build it again.
- A schedule only fires once its time has passed: a test of a few seconds sees none.
- One record takes about 1,000 writes a second; spread a busy counter with `split`.
