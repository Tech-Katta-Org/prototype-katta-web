// Why this file: the words the judge gives Python code, for the completions and for the help beside the code

const FUNCTION = { call: 'call("https://...", {...}, same_key=id, wait=3)', gives: 'status, answer', about: 'asks an outside company. status is its answer’s number: a refusal such as 500 is no error here, so check it. No answer within wait seconds is an error, which try catches. Without “status, answer =” in front, a refusal is an error too' }
// each part's words: how it is written after the part's name, and what it does
export const BOX_WORDS = {
  dynamodb: [
    ['read', 'read(key)', 'one record, or None. newest=True: never an old copy. remember=60: each copy of your code keeps it for 60 seconds'],
    ['save', 'save(key, {"name": value})', 'writes a whole record. only_if_new=True: False if it is there already'],
    ['change', 'change(key, {"name": value}, only_if={"version": 3})', 'changes some fields; False if only_if does not fit'],
    ['add', 'add(key, "count", by=1)', 'adds to a number, never losing one; gives the new number'],
    ['take', 'take(key, "left", 1)', 'takes from a number if enough is there and gives True (also when 0 is left), else False'],
    ['delete', 'delete(key)', 'removes a record'],
    ['read_many', 'read_many(key, limit=20, newest_first=True)', 'records under one key in the order of their sort value; after=, before=. 100 without a limit, 1000 at most. newest=True: never an old copy. No remember= here: only read has it'],
    ['read_total', 'read_total(key, "count")', 'the sum of a split counter. newest=True: never an old sum'],
  ],
  sqs: [
    ['send', 'send({"id": id})', 'puts a message in the queue; its function gets the fields as parameters'],
    ['later', 'later({"id": id}, seconds=60)', 'the message arrives after so many seconds, up to a minute late. name=id: only once'],
  ],
  s3: [
    ['save', 'save(key, {"name": value})', 'writes a file. only_if_new=True: only when there is none, and it says whether it did'],
    ['read', 'read(key)', 'reads a file, or None'],
    ['link', 'link(key, "upload", seconds=300)', 'an address to send the file to, or with "download" to fetch it'],
    ['delete', 'delete(key)', 'removes a file'],
  ],
  cache: [
    ['read', 'read(key)', 'what is kept, or None. remember=60: each copy of your code keeps it for 60 seconds'],
    ['save', 'save(key, {"name": value}, forget_after=60)', 'keeps it for some seconds. only_if_new=True: False if it is there already'],
    ['add', 'add(key, "count", by=1)', 'counts; gives the new number'],
    ['delete', 'delete(key)', 'forgets it'],
  ],
  search: [
    ['save', 'save(key, {"text": text})', 'found about a second later. version=now(): an older write changes nothing'],
    ['find', 'find(text, limit=20)', 'the records that hold a word of the text, best match first. At most 1,000'],
    ['find', 'find(text, every_word=True, typos=True, look_in="text")', 'every_word: all the words. typos: a wrong letter is fine. look_in: only this field, or a list of fields'],
    ['find', 'find(text, where={"owner": owner}, between={"day": [first, last]})', 'only records with exactly this owner, and a day from first to last. None leaves an end open'],
    ['find', 'find(text, order_by=["-day", "name"], limit=20, skip=20)', 'sorted; - is the largest first. skip=20 gives the second page'],
    ['find', 'find(None, where={"owner": owner})', 'every record that fits, whatever its words'],
    ['read', 'read(key)', 'one record, or None'],
    ['delete', 'delete(key)', 'removes a record. version=now(): an older write changes nothing'],
  ],
  cdn: [['forget_copy', 'forget_copy(f"/items/{id}")', 'drops the copies of one path']],
  mail: [['mail', 'mail(to, "Subject", text)', 'sends one mail']],
  text_messages: [['sms', 'sms(to, text)', 'sends one text message']],
}
const sends = [['send', 'send({"id": id})', 'hands the message on']]
Object.assign(BOX_WORDS, {
  document_database: BOX_WORDS.dynamodb.filter(([w]) => w !== 'read_many'),
  wide_column: BOX_WORDS.dynamodb.filter(([w]) => w !== 'read_many' && w !== 'take'),
  sns: sends, event_bus: sends, workflow: sends, delivery: sends,
  stream: [['send', 'send({"id": id}, order_by=id)', 'messages with the same order_by stay in order']],
})
// a key-value table with many records under one key: every word takes the sort value too, and the record has it as .sort
const SORTED = [
  ['read_many', 'read_many(key, limit=20, newest_first=True)', 'the records under one key, in the order of their sort value (record.sort). after=x: those with a larger sort value than x, before=x: a smaller one, x itself is left out. 100 without a limit, 1000 at most: for more, go on with after= the last one you got, or with before= when the newest come first. newest=True: never an old copy. No remember= here: only read has it'],
  ...BOX_WORDS.dynamodb.filter(([w]) => w !== 'read_many' && w !== 'read_total').map(([w, text, about]) => [w, text.replace('(key', '(key, sort'), about]),
]
const PARTED = BOX_WORDS.dynamodb.filter(([w]) => w === 'add' || w === 'read_total').map(([w, text, about]) => [w, text.replace(', by=1', ''), about])

// The database's own SQL, with one of its tables, so that the line can be tried as it stands
function ownSql(tables) {
  const [table, { columns = {}, key = [] }] = Object.entries(tables)[0]
  const id = [key].flat()[0] ?? Object.keys(columns)[0] ?? 'id'
  return [
    ['sql', `sql("SELECT * FROM ${table} WHERE ${id} = :${id}", ${id}=${id})`, 'your own SQL: SELECT, INSERT, UPDATE, DELETE and WITH (also RECURSIVE), with JOIN, GROUP BY, ON CONFLICT, RETURNING, FOR UPDATE. Gives a list of rows, or how many rows it changed. Values go beside the text, never into it. newest=True: never an old copy'],
    ['sql', `sql("DELETE FROM ${table} WHERE ${id} = :${id}", ${id}=${id}, must_change=True)`, 'in together(...): if no row was changed, none of the writes is kept and together gives False'],
  ]
}

// Why these: the judge takes each as a column that add and take can count in
const NUMBERS = ['number', 'n', 'integer', 'int', 'bigint']

// The words of one table of a SQL database, with its own columns, so that a line fits the table as it stands
function sqlWords({ columns = {}, key = [], unique, index }) {
  const keys = [key].flat()
  const names = Object.keys(columns)
  const free = names.filter((name) => !keys.includes(name))
  const other = free[0] ?? 'name'
  const number = free.find((name) => NUMBERS.includes(columns[name])) ?? 'count'
  const at = keys.join(', ')
  const quick = [index ?? [], unique ?? []].flat().map((one) => [one].flat().join(' and '))
  const search = keys.length > 1 ? keys[0] : other
  return [
    ['read', `read(${at})`, `one row, or None. Any column finds it too: read({"${other}": ${other}}). newest=True: never an old copy`],
    ['read_many', `read_many({"${search}": ${search}}, in_order_of="${number in columns ? number : keys.at(-1)}", limit=20)`, `the rows that fit, like WHERE: 100 without a limit, 1000 at most. Also newest_first=True, after=, before=, newest=True (never an old copy). Quick to search by: ${[keys[0], ...quick].join('; ')}. A search by another column reads the whole table: add it to index`],
    ['save', `save(${at}, {"${other}": ${other}})`, 'writes a whole row. only_if_new=True: False if it is there already'],
    ['change', `change(${at}, {"${other}": ${other}}, only_if={"${other}": "old"})`, 'changes some columns; False if only_if does not fit, so of two at once only one wins. Without only_if a row that is missing is made, so the log says INSERT'],
    ['add', `add(${at}, "${number}", by=1)`, 'adds to a number, never losing one; gives the new number'],
    ['take', `take(${at}, "${number}", 1)`, 'takes from a number if enough is there and gives True (also when 0 is left), else False'],
    ['delete', `delete(${at})`, 'removes a row'],
    ['read_total', `read_total({"${search}": ${search}}, "${number}")`, 'the sum of a column. newest=True: never an old sum'],
  ]
}

export const PLAIN_WORDS = [
  ['fail', 'fail(404, "not_found")', 'answers with an error and ends. Such as 404 not there, 409 taken, or fail(503, "busy"): not possible right now, try later'],
  ['return', 'return {"id": id}', 'answers; return 201, {...} for another status'],
  ['together', 'together(A.save(...), B.change(...))', 'all of these writes or none; False if one did not fit. Write them right inside it, also as a list: [A.take(x.id, "left", 1) for x in items]. A write you made before is already done'],
  ['make_code', 'make_code(8)', 'random letters and digits; make_code(8, value) is always the same for a value. digits(6): only digits'],
  ['now', 'now()', 'the time now, a whole number: milliseconds since 1970, so 60 seconds are 60_000. iso(now()) writes it as a date'],
  ['for', 'for attempt in range(5):', 'tries again, or goes through a list; break leaves it, continue starts the next round. while works too'],
  ['def', 'def total(items, fee=0):', 'a function of your own. It may return anywhere, answer with fail(...) and use your parts'],
  ['day', 'day(value)', 'the day as "2030-01-31", from a time such as now() or from a text. None when the text is not a real date. A value of the request called day hides this word: then call day(...) in a small function of your own, as in part 9 of the examples'],
  ['add_months', 'add_months("2030-01-31", 1)', 'the same day of a later month, or its last day: "2030-02-28". Below zero goes back'],
  ['add_days', 'add_days("2030-01-31", 1)', 'the day after so many days: "2030-02-01"'],
  ['weekday', 'weekday("2030-01-31")', '0 is Monday, 6 is Sunday'],
  ['iso', 'iso(now())', 'a time as "2030-01-31T10:00:00Z"; moment(text) turns it back into milliseconds'],
  ['is_whole', 'is_whole(value, 1, 100)', 'a whole number in this range'],
  ['is_text', 'is_text(value, 1, 60)', 'a text of this length'],
  ['is_list', 'is_list(value, 1, 10)', 'a list of this length'],
  ['is_number', 'is_number(value)', 'any number'],
  ['fits', 'fits(value, "[a-z0-9-]{1,30}")', 'a text of this form, written as a regular expression'],
  ['append', 'items.append(value)', 'adds to a list; [x.name for x in items if x.count > 0] makes one from another'],
  ['get', 'record.get("name", 0)', 'a field that may be missing; also keys(), values(), items()'],
  ['put', 'put(record, name, value)', 'the record with one more field, whose name is worked out'],
  ['lower', 'text.lower()', 'also upper, strip, split, startswith, replace; text.zfill(3) puts zeros in front, so 7 becomes 007'],
  ['str', 'str(value)', 'a value as text. f"{user}-{day}" puts values into a text'],
  ['int', 'int(value)', 'the whole number in a text such as "12"; of 3.9 it gives 3. A text that is no number is an error (ValueError). What comes in an address is always a text'],
  ['whole', 'whole(value)', 'the whole number in a text, or None when it is not one: safe for what a caller sent'],
  ['len', 'len(items)', 'how many; also sum, min, max, abs, round, floor, log. log is the logarithm, not a way to write a line: print() does that, and what it writes can show in the results'],
  ['sorted', 'sorted(items, key=lambda x: x.at, reverse=True)', 'in order; also reversed(items), set(items) for each value once, list(record) for its names'],
  ['range', 'range(10)', 'the numbers 0 to 9; any(...) and all(...) ask about a list'],
  ['join', '", ".join(items)', 'one text from a list; words(text) gives the words of a text in small letters'],
  ['hash', 'hash(value)', '64 characters 0-9 and a-f, always the same for one value; int(hash(value)[:8], 16) makes a number of it'],
  ['isinstance', 'isinstance(value, str)', 'whether it is a str, int, list, dict or bool'],
  ['del', 'del record["name"]', 'takes a field out of a record; record["name"] = value puts one in'],
  ['try', 'try: ... except Exception: ...', 'what to do when a line fails, such as a part that is away. It does not catch fail()'],
  ['router', '@router.post("/notes", status_code=201)', 'above a function: the address it answers. Also get, put, patch and delete'],
  ['on_message', '@on_message', 'above a function: runs for each message. @on_file for a new file: def take_it(key) gets its key. @on_timer for a clock. def mail_it(id, message_id) also gets the message\'s own number'],
  ['call', FUNCTION.call, FUNCTION.about],
  ['TryAgain', 'raise TryAgain', 'in a message: bring it back later. In a request: answers 500'],
]
const PYTHON = 'len sum min max sorted reversed range round abs any all int str set list isinstance get put text whole pad hash unique without join words add_days moment digits'.split(' ')
const KEYS = 'only_if_new=True only_if={} newest=True newest_first=True remember= in_order_of= limit= after= before= by= seconds= forget_after= same_key= wait= status_code= version= must_change=True name= order_by= reverse=True'.split(' ')

export const NO_WORDS = []
// `sort`, `split` and `table` are the part's own settings, which change how its words are written
export function wordsOf(type, { sort, split, table, tables } = {}) {
  if (tables) return ownSql(tables)
  if (type === 'sql_database') return table ? sqlWords(table) : NO_WORDS
  if (type === 'dynamodb' && sort) return SORTED
  return split ? PARTED : (BOX_WORDS[type] ?? NO_WORDS)
}

// CodeMirror's source of completions; `boxes()` gives [{ name, type }] that this file may use
export const completer = (boxes) => (context) => {
  const line = context.state.doc.lineAt(context.pos)
  const before = line.text.slice(0, context.pos - line.from)
  if (/^\s*#/.test(before)) return null
  const dot = /((?:[A-Za-z]\w*\.)?[A-Za-z]\w*)\.(\w*)$/.exec(before)
  if (dot) {
    // after a SQL database come its tables
    const tables = boxes().filter((b) => b.name.startsWith(`${dot[1]}.`))
    const whole = boxes().find((b) => b.name === dot[1])
    const own = (b) => wordsOf(b.type, b).map(([label, apply, info]) => ({ label, apply, detail: info, type: 'function' }))
    if (tables.length) return { from: context.pos - dot[2].length, options: [...tables.map((b) => ({ label: b.name.slice(dot[1].length + 1), type: 'variable' })), ...(whole ? own(whole) : [])] }
    return whole ? { from: context.pos - dot[2].length, options: own(whole) } : null
  }
  const word = /[A-Za-z_]\w*$/.exec(before)?.[0] ?? ''
  if (!word && !context.explicit) return null
  return {
    from: context.pos - word.length,
    options: [
      ...boxes().map(({ name }) => ({ label: name, type: 'variable', boost: 2 })),
      ...PLAIN_WORDS.map(([label, apply, info]) => ({ label, apply, detail: info, type: 'function', boost: 1 })),
      ...PYTHON.filter((label) => !PLAIN_WORDS.some(([word]) => word === label)).map((label) => ({ label, type: 'function' })),
      ...KEYS.map((label) => ({ label, type: 'property' })),
      // the names already written in this file
      ...[...new Set(context.state.doc.toString().match(/\b[a-z_]\w{2,}\b/g) ?? [])].filter((w) => w !== word).slice(0, 300).map((label) => ({ label, type: 'variable', boost: -1 })),
    ],
    validFor: /^\w*$/,
  }
}
