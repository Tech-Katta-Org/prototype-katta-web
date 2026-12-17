import test from 'node:test'
import assert from 'node:assert/strict'
import { scan, sdkCalls, definedFunctions, formatWhitespace } from '../../src/problem/python-check.js'

const messages = (text) => scan(text).errors.map((e) => `${e.line}:${e.message}`)

test('valid code gives no errors, including strings, comments and continuation lines', () => {
  const ok = [
    'from katta import call, db',
    '',
    '# a comment with ( an open bracket',
    'def get_status(order_id):',
    '    """A docstring with "quotes" and (brackets',
    '    over two lines."""',
    '    row = db("orders_db").get(order_id)',
    '    total = (1 +',
    '             2)',
    '    s = "it\'s" + \'say "hi"\' + r"\\d" + f"{row}"',
    '    if row is None:',
    '        return {"a": [1, 2, 3]}',
    '    else:',
    '        return row  \\',
    '            or None',
    '',
    'class A: pass',
    '',
  ].join('\n')
  assert.deepEqual(messages(ok), [])
})

test('an unclosed or mismatched bracket is reported where it was opened or closed', () => {
  assert.deepEqual(messages('x = (1, 2\ny = 3\n'), ['1:"(" is never closed.'])
  assert.deepEqual(messages('x = 1)\n'), ['1:Unmatched ")".'])
  assert.deepEqual(messages('x = (1]\n'), ['1:"]" does not match "(" on line 1.'])
})

test('a string that is not closed is reported on its line, a triple-quoted one at its start', () => {
  assert.deepEqual(messages('x = "abc\ny = 1\n'), ['1:This string is never closed.'])
  assert.deepEqual(messages('x = 1\ns = """abc\ndef\n'), ['2:This triple-quoted string is never closed.'])
})

test('a block keyword line needs its colon', () => {
  assert.deepEqual(messages('def f(x)\n    return 1\n'), ['1:Expected ":" at the end of this def line.'])
  assert.deepEqual(messages('if x == 1\n    pass\n'), ['1:Expected ":" at the end of this if line.'])
  // a colon inside brackets does not count, a one-line body is fine
  assert.deepEqual(messages('if {"a": 1}["a"]:\n    pass\nelse: pass\n'), [])
})

test('indentation: a block needs a body, an indent needs a reason, a dedent must land on an outer level', () => {
  assert.deepEqual(messages('def f():\nx = 1\n'), ['1:Expected an indented block after this line.'])
  assert.deepEqual(messages('def f():\n'), ['1:Expected an indented block after this line.'])
  assert.deepEqual(messages('x = 1\n    y = 2\n'), ['2:Unexpected indent.'])
  assert.deepEqual(messages('if a:\n        x = 1\n    y = 2\n'), ['3:This indent does not match any outer level.'])
  assert.deepEqual(messages('if a:\n\tx = 1\n  \ty = 2\n').filter((m) => /mixed/.test(m)).length, 1)
  // blank lines and comments never count as a line of the block
  assert.deepEqual(messages('def f():\n\n    # note\n\n    return 1\n'), [])
})

test('SDK calls with a plain-text name are found, with the place of the name', () => {
  const text = [
    'row = db("orders_db").get(1)',
    'call("order_service", "get_status", id)',
    'publish("status_topic", {"a": 1})',
    'x = cache("hot")',
    'external("push").send(1)',
    '@on("status_topic")',
    'def handle(m): pass',
    'name = "orders_db"',
    'db(name)',
    'obj.call("not_sdk")',
    'on("bare")',
    'f"{db}"',
  ].join('\n')
  const calls = sdkCalls(scan(text).tokens)
  assert.deepEqual(calls.map((c) => [c.op, c.name, c.line]), [['db', 'orders_db', 1], ['call', 'order_service', 2], ['publish', 'status_topic', 3], ['cache', 'hot', 4], ['external', 'push', 5], ['on', 'status_topic', 6]])
  assert.deepEqual([calls[0].col, calls[0].end], [9, 9 + '"orders_db"'.length])
})

test('definedFunctions lists top-level defs only', () => {
  assert.deepEqual(definedFunctions('def a(): pass\nasync def b(x): pass\nclass C:\n    def d(self): pass\n# def e():\n'), ['a', 'b'])
})

test('formatWhitespace only tidies spaces: tabs at the line start, trailing spaces, the final newline', () => {
  assert.equal(formatWhitespace('def f():\t\n\treturn 1   \n\n\n'), 'def f():\n    return 1\n')
  const clean = 'def f():\n    return 1\n'
  assert.equal(formatWhitespace(clean), clean)
  // the lines of a docstring are text: their spaces are left alone
  const doc = 'def f():\n    """a  \n    b  """\n'
  assert.equal(formatWhitespace(doc), doc)
  // a tab inside a line stays
  assert.equal(formatWhitespace('x = "a\tb"\n'), 'x = "a\tb"\n')
  // it never changes how the code reads: the same tokens before and after
  const messy = 'if x:  \n\ty = (1,\n\t     2)  \n'
  const tok = (t) => scan(t).tokens.map((k) => k.value)
  assert.deepEqual(tok(formatWhitespace(messy)), tok(messy))
})
