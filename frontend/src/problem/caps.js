// caps: the most a problem lets a part's number setting be (first-user test, pain 4). The judge file's `caps` clamp instances, replicas, nodes and shards when it
// judges (JUDGE.md 8.3.1), so a setting above the cap changes nothing but the judge's note. The settings box shows the cap up front instead, so a reader does not
// find "1 replica at most" only in a hint after a Submit. Pure, so the rule is a unit test.

// The settings a problem's caps clamp, each by the key a block declares for it. The same six the judge reads (judge/core/scale.js CAPPED).
export const CAPPED_SETTINGS = Object.freeze(['instances', 'maxInstances', 'replicas', 'shards', 'nodes', 'partitions'])

// The cap for one setting key, or null when the problem sets none (or the key is not one the caps clamp)
export const capFor = (judge, key) => {
  if (!CAPPED_SETTINGS.includes(key) || !judge || !judge.caps || typeof judge.caps !== 'object') return null
  const v = judge.caps[key]
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null
}

// The range a setting's box takes: the block's own, lowered to the cap when the cap is lower, with the hint line for it ('' when the cap changes nothing).
// `def` is the block's setting ({ key, min, max, ... }). Why the cap never goes under `min`: a box whose largest value is below its smallest would accept nothing.
export const limitsFor = (def, judge) => {
  const cap = capFor(judge, def.key)
  if (cap === null || cap >= def.max) return { min: def.min, max: def.max, hint: '' }
  return { min: def.min, max: Math.max(def.min, cap), hint: `This problem allows at most ${cap}` }
}
