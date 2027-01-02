// Why this file: all a reader needs to write their first handler, short enough to read in two minutes
const Code = ({ children }) => <pre className="howcode">{children.trim()}</pre>

// Why by what the judge calls a part: the sections for what is drawn then stand first in the contents
const SECTIONS = [
  ['request', 'Answer a request', ['lambda', 'server']],
  ['once', 'When two people press at once'],
  ['later', 'Work for later', ['sqs', 'stream']],
  ['order', 'Lists in order', ['dynamodb']],
  ['after', 'Something that ends after a time'],
  ['unchanged', 'Change it only if nobody else did'],
  ['sql', 'Tables of a SQL database', ['sql_database']],
  ['faster', 'Faster reads', ['cache']],
  ['search', 'Search by words, and a function of your own', ['search']],
  ['files', 'Files, and other parts', ['s3', 'cdn', 'sns', 'event_bus', 'workflow']],
  ['values', 'Numbers, texts, times and answers'],
  ['outside', 'Ask an outside company'],
  ['judged', 'How your design is judged'],
  ['know', 'Good to know'],
]

// [the sections for the parts of this drawing, the others], each in the order of the page
export const contentsOf = (types) => {
  const drawn = SECTIONS.filter(([, , of]) => of?.some((type) => types.includes(type)))
  return [drawn, SECTIONS.filter((one) => !drawn.includes(one))]
}

// Why buttons that scroll: a link with # would be taken by the page's own addresses
const Contents = ({ title, list }) =>
  list.length > 0 && (
    <>
      <p className="quiet">{title}</p>
      <ul className="howlist">
        {list.map(([id, words]) => (
          <li key={id}>
            <button type="button" className="link" onClick={() => document.getElementById(`how-${id}`).scrollIntoView({ block: 'start' })}>
              {words}
            </button>
          </li>
        ))}
      </ul>
    </>
  )

export function HowToCode({ types = [] }) {
  const [drawn, others] = contentsOf(types)
  return (
    <article className="prose">
      <h2>How to code a design</h2>
      <nav aria-label="Contents">
        <Contents title="For the parts you drew" list={drawn} />
        <Contents title={drawn.length ? 'The rest' : 'Contents'} list={others} />
      </nav>
      <p>Each part of your drawing has one file. Functions and servers have code; the other parts, such as tables and queues, have their settings, and code uses them by their name. An arrow lets a file use a part.</p>
      <h3 id="how-request">1. Answer a request</h3>
      <p>Your file starts with a handler for every address of the problem. Its parameters come from the path, the query and the body. One that was not sent is None.</p>
      <Code>{`
@router.post("/notes", status_code=201)
def add_note(text):
    if not is_text(text, 1, 200):
        fail(400, "invalid_text")
    id = make_code(12)
    Notes.save(id, {"text": text, "at": now()})
    return {"id": id}

@router.get("/notes/{id}")
def read_note(id):
    note = Notes.read(id)
    if note is None:
        fail(404, "not_found")
    return {"id": id, "text": note.text}
`}</Code>
      <h3 id="how-once">2. When two people press at once</h3>
      <p>Never read a number, change it and save it: someone else may do the same between your two lines. Use a write that checks.</p>
      <Code>{`
# only the first one gets the name
if not Names.save(name, {"owner": id}, only_if_new=True):
    fail(409, "taken")

Counts.add(id, "views")             # never loses one
if not Stock.take(id, "left", 1):   # never below zero
    fail(409, "sold_out")

# all of these or none
if not together(
    Seats.save(seat, {"visit": id}, only_if_new=True),
    Visits.save(id, {"seat": seat}),
):
    fail(409, "taken")
`}</Code>
      <h3 id="how-later">3. Work for later</h3>
      <p>Send a message to a queue, and draw an arrow from the queue to a second function. A message can arrive twice, so doing the work twice must change nothing.</p>
      {/* Why said: without order_by two changes of one thing can arrive the other way round */}
      <p>A stream keeps the messages of one thing in order: <code>{'Changes.send({"id": id}, order_by=id)'}</code>.</p>
      <Code>{`
ToMail.send({"id": id})

@on_message
def mail_it(id):
    note = Notes.read(id, newest=True)
    Mail.mail(note.to, "Hello", note.text)
`}</Code>
      <h3 id="how-order">4. Lists in order</h3>
      <p>In the settings of a key-value store, choose Many records under one key. Then every call takes a key and a sort value. In messages this setting is called sort: “sort: text” means Text order, “sort: number” Number order.</p>
      <Code>{`
Posts.save(author, at, {"text": text})
newest = Posts.read_many(author, limit=20, newest_first=True, newest=True)
return {"posts": [{"at": p.sort, "text": p.text} for p in newest]}
`}</Code>
      <p>Here, outside a SQL database, a record’s field can’t be called id or sort: those are its key. Write {'{"visit": id}'}, not {'{"id": id}'}.</p>
      <p>One call gives 1000 records at most, and 100 when you give no limit. For more, call again with <code>after=</code> the sort value of the last one, or <code>before=</code> it when the newest come first.</p>
      <p>newest_first=True turns the order around. newest=True is something else: never an old copy, so what was saved a moment ago is there.</p>
      <h3 id="how-after">5. Something that ends after a time</h3>
      <p>Save the moment it ends and compare it with now(). Nothing has to run at that moment: whoever looks next sees that it is over. To act by yourself, send a message that arrives later.</p>
      <Code>{`
# taken for one minute, by one person; free again when the time is over
# (every seat is saved at the start with "until": 0)
seat = Seats.read(id, newest=True)
if seat.until > now():
    fail(409, "taken")
if not Seats.change(id, {"by": person, "until": now() + 60_000}, only_if={"until": seat.until}):
    fail(409, "taken")   # somebody else was quicker

Reminders.later({"id": id}, seconds=60)   # a queue; the message comes in a minute
`}</Code>
      <h3 id="how-unchanged">6. Change it only if nobody else did</h3>
      <p>only_if compares and writes in one step. When it says False, read again and try again, a few times.</p>
      <Code>{`
for attempt in range(5):
    job = Jobs.read(id, newest=True)
    if job is None or job.state != "waiting":
        fail(409, "not_waiting")
    if Jobs.change(id, {"state": "running"}, only_if={"state": "waiting"}):
        return {"job_id": id}
fail(503, "busy")
`}</Code>
      <h3 id="how-sql">7. Tables of a SQL database</h3>
      <p>Open the database's file and write its tables. A table’s key names one or two columns; if you need three, join two values into one column. A column is text, number, integer or bigint. integer is a whole number as in PostgreSQL: 7 / 2 gives 3. It ends at 2,147,483,647; bigint is the same for larger ones, such as now(). In code each table is a part of its own, and the usual reads and writes are short words. For all else write your own SQL (PostgreSQL). An index makes a search quick.</p>
      <Code>{`
# in the database's file
jobs:
  columns: {id: text, pool: text, state: text, at: number}
  key: id
  index: [[pool, state]]

# in your code
Db.jobs.save(id, {"pool": pool, "state": "waiting", "at": now()})
oldest = Db.jobs.read_many({"pool": pool, "state": "waiting"}, in_order_of="at", limit=10)
# a key of two columns, such as key: [card, order], is two values: Db.spends.read(card, order)

# your own SQL; each :name gets its value beside the text
busy = Db.sql("""
    SELECT pool, count(*) AS waiting FROM jobs
    WHERE state = 'waiting' AND at < :before
    GROUP BY pool ORDER BY waiting DESC LIMIT 5
    """, before=now() - 60_000)
return {"pools": [{"pool": b.pool, "waiting": b.waiting} for b in busy]}

# take the oldest job; two runners at once never get the same one
taken = Db.sql("""
    UPDATE jobs SET state = 'running' WHERE id = (
        SELECT id FROM jobs WHERE pool = :pool AND state = 'waiting'
        ORDER BY at LIMIT 1 FOR UPDATE SKIP LOCKED)
    RETURNING id
    """, pool=pool)

# several statements as one transaction: all of them or none. Write each one out here.
# An INSERT of a key that is there already is an error; with ON CONFLICT DO NOTHING and
# must_change=True none is done and together gives False
if not together(
    Db.sql("UPDATE purses SET cents = cents - :price WHERE id = :id AND cents >= :price",
           id=owner, price=price, must_change=True),
    Db.sql("INSERT INTO buys (id, owner) VALUES (:buy, :id)", buy=buy_id, id=owner),
):
    fail(409, "not_enough")
`}</Code>
      {/* Why said: readers wrote "id" into a key-value record, joined SQL from pieces and guessed the order of names, and only a run told them */}
      <p>Write your statement as one text and give each value beside it by its name. Never put a value into the text with + or an f-string: what a caller sends could then change your statement.</p>
      <p>Texts are sorted character by character, as with COLLATE "C": capital letters come before small ones, so "Zed" is before "adam".</p>
      <p>PostgreSQL and Aurora take the same SQL. Aurora DSQL has no machines and nobody waits there: of two writes of one row at one moment, one is tried again by itself, up to 8 times; if it still loses, the line ends with an error, which <code>try</code> and <code>except</code> can catch. It has FOR UPDATE in a SELECT of its own, but not FOR SHARE, SKIP LOCKED or NOWAIT.</p>
      <h3 id="how-faster">8. Faster reads</h3>
      <p>What rarely changes can be kept: in the memory of each copy of your code, or in a cache that all copies share.</p>
      {/* Why said: readers wrote it on read_many, which only a run refused */}
      <p>Only <code>read</code> has <code>remember=</code>: <code>read_many</code> has not.</p>
      <Code>{`
paste = Pastes.read(id, remember=60)      # up to a minute old

page = Quick.read(id)                     # a cache
if page is None:
    page = Pages.read(id)
    if page is None:
        fail(404, "not_found")
    Quick.save(id, {"text": page.text}, forget_after=60)
`}</Code>
      <h3 id="how-search">9. Search by words, and a function of your own</h3>
      <p>A search engine finds records by the words in them, about a second after they are saved. A word is a run of letters, digits and _, so 5_6 is one word and e-mail is two; capital letters do not matter. Keep the real record in a table and fill the index from a queue.</p>
      <Code>{`
# A value of the request called day hides the word day(...), as in all Python.
# In a function of its own, as here, the word works.
def check_day(day_text):
    if not day(day_text):
        fail(400, "invalid_day")

@router.get("/search")
def search(owner, text, from_, to):
    check_day(from_)
    check_day(to)
    found = Index.find(text, every_word=True, look_in="text",
        where={"owner": owner}, between={"day": [from_, to]},
        order_by="-day", limit=20)
    return {"items": [{"id": n.id, "text": n.text} for n in found]}
`}</Code>
      {/* Why said here: the three were shown in one line of code and explained only in the list over the editor */}
      <p>In <code>find</code>, <code>{'where={"owner": owner}'}</code> keeps only records with exactly that value. <code>{'between={"day": [first, last]}'}</code> keeps a value from first to last, and None leaves an end open. <code>{'order_by=["-day", "name"]'}</code> sorts: - means the largest first, and the next name breaks a tie.</p>
      <h3 id="how-files">10. Files, and other parts</h3>
      {/* Why said: these commands stood only in the closed list above the editor, and readers did not find them */}
      <p>Use a part by its name in the drawing, after you draw an arrow to it. A files box keeps one file under each name.</p>
      <Code>{`
Photos.save(id, {"owner": person})   # writes a file
photo = Photos.read(id)              # the file, or None
Photos.delete(id)
url = Photos.link(id, "upload", seconds=300)   # the caller sends the file here
url = Photos.link(id, "download")              # or fetches it here

@on_file
def take_it(key):                    # runs for each new file, with an arrow from the box
    photo = Photos.read(key)

Sms.sms(to, "Your code is 123456")   # text messages
Front.forget_copy(f"/items/{id}")    # a CDN drops its copies of one path
`}</Code>
      <p>A topic, an event bus and a workflow have <code>send</code>, as a queue has.</p>
      {/* Why said: one reader drew a workflow and could not find out what a step is, another took "comes back later" for ever */}
      <p>A workflow runs functions one after the other. Draw an arrow from your code to it and from it to each function, in their order, and write each of them with <code>@on_message</code>: all get the fields that were sent. The next one runs when the one before has ended; after an error the workflow ends, unless “Tries of a step” is more than 1, which counts the first try too.</p>
      <p>An error in <code>@on_file</code>, or in a function that a topic starts, is tried again twice, after 1 and 2 minutes; then the work is given up. For work that must not be lost send a message to a queue: it comes back for 4 days, or as often as “Tries before it goes to the second queue” says.</p>
      <h3 id="how-values">11. Numbers, texts, times and answers</h3>
      <p>now() is the time as a whole number: milliseconds since 1970. str() makes a text of a value and int() a whole number of a text. int() of a text that is no number is an error, so for what a caller sent use whole(), which gives None then. A plain return answers 200; write return 201, {'{...}'} for another status. fail() ends with an error: 503 says that it can't be done now and the caller may try again.</p>
      <Code>{`
made = now()                          # such as 1893456000000
id = str(made) + "-" + make_code(6)   # a text
limit = whole(how_many) or 20         # from the address, where all is text
if not Seats.take(show, "free", 1):
    fail(503, "busy")
return 201, {"id": id, "made": iso(made)}
`}</Code>
      <h3 id="how-outside">12. Ask an outside company</h3>
      {/* Why said: readers took a refused push for a sent one, as the line raised no error, and tried it out with print */}
      <p>Some problems name a company that your code calls, with its address. You get two things back: status, the number of its answer, and answer, what it sent, or None. A refusal such as 500 is no error in your code. Only when no answer comes within <code>wait</code> seconds the line fails.</p>
      <Code>{`
try:
    status, answer = call("https://pay.example.com/charge", {"cents": 500}, same_key=id, wait=3)
except Exception:
    status = 0          # no answer: it may have been done all the same
if status != 200:
    raise TryAgain      # in a message: it comes again; same_key keeps it from being done twice
Orders.change(id, {"paid": True})
`}</Code>
      <h3 id="how-judged">How your design is judged</h3>
      <p>Any design that works passes; there is no single right drawing. The judge only plays the callers: it asks the addresses of the problem and looks at the answers.</p>
      <ul className="bullets">
        {/* Why said: the tests ask again at once, and no page said so */}
        <li>What was answered must show in the very next request, unless the problem’s text allows a delay, such as “within 30 seconds”.</li>
        {/* Why the minutes: a queue that gives up after some tries uses them up in a long outage, and a page that said only 10 seconds hid that */}
        <li>Reliability: a machine stops after each step, services fail for 10 seconds, and for some problems for 3 minutes, and messages come twice. Nothing that was answered may be lost.</li>
        <li>Scalability: in the busiest second every address must be fast enough. The tests send a part of the stated peak, so the judge also works out what each part needs for all of it: less than a fifth of that fails, a little too small is only advice.</li>
        {/* Why said: problems give p99 and the judge asks for 95 of 100, which three readers took for a mistake */}
        <li>Speed: “p99: 200 ms” means that 99 of 100 requests should be answered within 200 ms. That is the real goal. The test asks for 95 of 100 of the busiest second: it plays only a few hundred requests, too few to judge 1 in 100 fairly, so it is a little milder.</li>
        <li>Security: a part may only reach what has an arrow. An arrow your code never uses is a right nobody needs.</li>
        <li>A red line beside the marks is advice: it does not change whether you pass.</li>
        <li>Not looked at: who signs in, whether the data of years fits on your machines, and how long work in the background takes with millions of records. Think of all three yourself.</li>
      </ul>
      <h3 id="how-know">Good to know</h3>
      <ul className="bullets">
        <li>A read without newest=True can be a moment old. That is fine for a page, not for a decision.</li>
        <li>It is real Python and runs as you write it: while, classes and the standard library too. There are no threads, no asyncio, no network and no libraries of the cloud: use your parts and call(...).</li>
        <li>A record from a part has its fields both ways, note.text and note["text"]. A field it does not have is an error; note.get("text") gives None. A dictionary you make yourself has only the brackets.</li>
        {/* Why said: log reads like a way to write a line */}
        <li>print() writes a line into the Log of the part, beside each test. log is the logarithm.</li>
        <li>A record can have a name first: <code>{'row = {"at": now()}'}</code>, then <code>Notes.save(id, row)</code>.</li>
        <li>Keep what matters in your parts. A name outside your functions may still be there at the next request, but only in the same copy of your code.</li>
        <li>Mistakes are underlined while you type. The list "What you can write here" over the code has every word.</li>
        <li>Run is quick and nothing breaks. Submit also stops machines and lets services fail.</li>
      </ul>
    </article>
  )
}
