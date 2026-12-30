// Why this file: all a reader needs to write their first handler, short enough to read in two minutes
const Code = ({ children }) => <pre className="howcode">{children.trim()}</pre>

export function HowToCode() {
  return (
    <article className="prose">
      <h2>How to code a design</h2>
      <p>Each part of your drawing has one file. Functions and servers have code; the other parts, such as tables and queues, have their settings, and code uses them by their name. An arrow lets a file use a part.</p>
      <h3>1. Answer a request</h3>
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
      <h3>2. When two people press at once</h3>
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
      <h3>3. Work for later</h3>
      <p>Send a message to a queue, and draw an arrow from the queue to a second function. A message can arrive twice, so doing the work twice must change nothing.</p>
      <Code>{`
ToMail.send({"id": id})

@on_message
def mail_it(id):
    note = Notes.read(id, newest=True)
    Mail.mail(note.to, "Hello", note.text)
`}</Code>
      <h3>4. Lists in order</h3>
      <p>In the table's settings, choose many records under one key. Then every call takes a key and a sort value.</p>
      <Code>{`
Posts.save(author, at, {"text": text})
newest = Posts.read_many(author, limit=20, newest_first=True)
return {"posts": [{"at": p.sort, "text": p.text} for p in newest]}
`}</Code>
      <h3>Good to know</h3>
      <ul className="bullets">
        <li>A read without newest=True can be a moment old. That is fine for a page, not for a decision.</li>
        <li>It is a small part of Python: if, for, functions of your own, lists, dictionaries and text. There are no imports and no classes.</li>
        <li>Nothing is kept between two requests but what is in your parts.</li>
        <li>Mistakes are underlined while you type. The list "What you can write here" over the code has every word.</li>
        <li>Run is quick and nothing breaks. Submit also stops machines and lets services fail.</li>
      </ul>
    </article>
  )
}
