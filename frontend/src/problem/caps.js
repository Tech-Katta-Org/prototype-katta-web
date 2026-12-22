// caps: the most a problem lets a part's number setting be (first-user test, pain 4). The judge file's `caps` clamp instances, replicas, nodes and shards when it
// judges (JUDGE.md 8.3.1), so a setting above the cap changes nothing but the judge's note. The settings box shows the cap up front instead, so a reader does not
// find "1 replica at most" only in a hint after a Submit. Pure, so the rule is a unit test.

import { SIZE_PROPS } from '../judge2/hld/design.js'

// The settings a problem's caps clamp, each by the key a block declares for it. The same six the judge reads (judge/core/scale.js CAPPED).
export const CAPPED_SETTINGS = Object.freeze(['instances', 'maxInstances', 'replicas', 'shards', 'nodes', 'partitions'])

// The cap for one setting key, or null when the problem sets none (or the key is not one the caps clamp)
export const capFor = (judge, key) => {
  if (!CAPPED_SETTINGS.includes(key) || !judge || !judge.caps || typeof judge.caps !== 'object') return null
  const v = judge.caps[key]
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null
}

// The HLD judge's caps are by the judge's size names (copies, replicas, nodes, shards), and which size a setting is depends on the part's block (a wide-column
// store's "nodes" are shards, a cache's are nodes). The cap for this setting of this block, or null when there is none.
export const sizeCapFor = (judge, block, key) => {
  const size = SIZE_PROPS[block]?.[key]
  const v = size ? judge?.sizeCaps?.[size] : undefined
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null
}

// The range a setting's box takes: the block's own, lowered to the cap when the cap is lower, with the hint line for it ('' when the cap changes nothing).
// `def` is the block's setting ({ key, min, max, ... }). Why the cap never goes under `min`: a box whose largest value is below its smallest would accept nothing.
export const limitsFor = (def, judge) => {
  const cap = capFor(judge, def.key)
  if (cap === null || cap >= def.max) return { min: def.min, max: def.max, hint: '' }
  return { min: def.min, max: Math.max(def.min, cap), hint: `This problem allows at most ${cap}` }
}
