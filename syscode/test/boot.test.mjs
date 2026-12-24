// Why: a slow or lost connection must show a sentence and not a blank page
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Why the source page: the build keeps the body as it is written
test('the page says what is happening before any code has run', () => {
  assert.match(readFileSync(new URL('../index.html', import.meta.url), 'utf8'), /<div id="root"><p [^>]*>Loading syscode\. .*reload the page\.<\/p><\/div>/)
})
