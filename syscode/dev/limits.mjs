// Why this file: a service's card states a few of its real limits, taken from the capacity file the judge's numbers come from, each with its source
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// the most a card lists, so it stays short
const MOST = 4
// Why by hand: capacity.yaml names these by another product name than the catalog. Nothing else is guessed, so a neighbour's limits are never shown
const BY_HAND = {
  'load_balancer/gcp': 'gcp.cloud-load-balancing',
  'key_value_store/azure': 'azure.cosmos-db',
  'key_value_store/gcp': 'gcp.bigtable',
  'search/azure': 'azure.ai-search',
  'ml_model/azure': 'azure.foundry',
}
// Why the maker's own site only: a limit on the card must be one the maker itself states
export const DOCS_SITE = { aws: 'aws.amazon.com', azure: 'microsoft.com', gcp: 'google.com' }
// Why: the file also records what a page does not say, what was only seen in a search result and what the judge's own figure was derived from.
// None of those is a limit of the service
const NOT_A_LIMIT =
  /derivation|search result|not stated|figure is given|number is given|no figure given|no default number|no fixed (QPS|RU)|no exact IOPS|no per-database|key or value size limit|^Page lists|^The page (states no|lists only)|table lists|^Instance classes of|has 2 vCPUs\.$|query threads|^Performance guidance|cannot improve further|^Because /i
// Why: capacity.yaml counts SES inside Amazon SNS, and these pages say nothing about SES itself
const NOT_ITS_OWN = { 'aws.ses': '/general/latest/gr/sns.html' }

const numbers = (text) => text.match(/\d+(?:[,.]\d+)*/g) ?? []

// operation and category names, as UserRead or GetSecretValue: two sentences with equal numbers may be about different ones.
// The service's own title is left out, as PubSub in Azure Web PubSub tells no two sentences apart
const names = (text, title) => (text.match(/\b[A-Z][a-z]+[A-Z]\w*/g) ?? []).filter((name) => !title.includes(name))
const within = (part, whole) => part.every((x) => whole.includes(x))

// Why dropped: the file repeats a sentence under each budget it feeds, often shorter the second time with no new number
const repeats = (kept, { says, url }, title) =>
  kept.some((other) => other.says === says || (other.url === url && numbers(says).length > 0 && within(numbers(says), numbers(other.says)) && within(names(says, title), names(other.says, title))))

const fromMakers = (provider, url) => {
  const { protocol, hostname } = new URL(url)
  return protocol === 'https:' && (hostname === DOCS_SITE[provider] || hostname.endsWith(`.${DOCS_SITE[provider]}`))
}

// Answers { id: { read, facts: [[text, link]] } } for the services that have any. `read` is the oldest day one of their pages was read.
// A content folder without the file, as in the tests of the build's refusals, gives none
export function limitsOf(apiDir, services) {
  const file = join(apiDir, 'backend/judge2/hld/capacity.yaml')
  if (!existsSync(file)) return {}
  // the API's own YAML reader, so the file reads here as the judge reads it
  const YAML = createRequire(join(apiDir, 'backend/package.json'))('yaml')
  const kinds = Object.entries(YAML.parse(readFileSync(file, 'utf8')).kinds)
  const out = {}
  for (const { id, title, provider, block } of services) {
    const found = []
    for (const [kind, spec] of kinds) {
      const named = spec.canvas_kind === block && spec.services?.[provider]?.name.includes(title)
      if (!named && BY_HAND[`${kind}/${provider}`] !== id) continue
      for (const source of (spec.limits ?? []).flatMap((limit) => limit.sources ?? [])) {
        if (source.cloud !== provider || NOT_A_LIMIT.test(source.says) || !fromMakers(provider, source.url)) continue
        if (NOT_ITS_OWN[id] && source.url.includes(NOT_ITS_OWN[id])) continue
        if (!repeats(found, source, title)) found.push(source)
      }
    }
    if (!found.length) continue
    // texts with a number first, then the card keeps the file's order
    const chosen = new Set([...found].sort((a, b) => /\d/.test(b.says) - /\d/.test(a.says)).slice(0, MOST))
    const facts = found.filter((source) => chosen.has(source))
    out[id] = { read: facts.map((source) => String(source.read_on)).sort()[0], facts: facts.map(({ says, url }) => [says, url]) }
  }
  return out
}
