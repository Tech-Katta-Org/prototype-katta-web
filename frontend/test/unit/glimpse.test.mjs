// The landing's sample-problem card (K11): it shows the difficulty of the problem it opens, spelled as the problem page spells it. Rendered through Vite's
// server-side loader (the card is JSX); the problem's own difficulty is read from the API's content when the checkout is there.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { difficultyLabel } from '../../src/problemList.js'
import { API_DIR, skipNoApi } from '../helpers.mjs'

let server
let mod
let ui
// Why Vite's loader: Node cannot import .jsx, and the page's own build is what must be able to load this file
before(async () => {
  server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] } })
  mod = await server.ssrLoadModule('/src/landing/Glimpse.jsx')
  ui = await server.ssrLoadModule('/src/ui.jsx')
})
after(async () => server && server.close())

// Intent: one spelling everywhere: the chip on the card and on the problem page both say "Easy", never "easy" on one and "Medium" on the other
test('the card and the problem page chip spell the difficulty the same way', () => {
  const card = renderToStaticMarkup(createElement(mod.Glimpse))
  assert.match(card, new RegExp(`class="chip diff-${mod.GLIMPSE_DIFFICULTY}">${difficultyLabel(mod.GLIMPSE_DIFFICULTY)}<`))
  assert.equal(renderToStaticMarkup(createElement(ui.DifficultyChip, { difficulty: 'easy' })), '<span class="chip diff-easy">Easy</span>')
  assert.equal(difficultyLabel('odd'), 'odd', 'an unknown value is shown as it is')
})

// Intent: the card's difficulty is the linked problem's own, so it cannot drift from the content again
test('the card shows the linked problem\'s real difficulty (needs API_DIR)', { skip: skipNoApi }, () => {
  const slug = mod.GLIMPSE_PROBLEM.split('/').pop()
  const problem = JSON.parse(readFileSync(path.join(API_DIR, 'content/problems', `${slug}.json`), 'utf8'))
  assert.equal(mod.GLIMPSE_DIFFICULTY, problem.difficulty)
})
