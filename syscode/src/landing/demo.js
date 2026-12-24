// Why pure: one function turns "which switch, which fixes" into the drawing and the verdict, so the two cannot disagree
export const NONE = { traffic: false, server: false, zone: false }

const WORDS = {
  traffic: ['The one app server is full at 10x the traffic, so requests queue up in front of it.', 'Copies of the app server share the load, and the cache answers most reads.'],
  server: ['The only app server is gone, so no request gets an answer.', 'Another server takes its requests.'],
  zone: ['Zone A is gone, and it held the only app server and the only database.', 'Zone B takes over: its app server answers and the standby database becomes the main one.'],
}
// Why named: these arrows lead to parts that get no request once the server in front of them is gone
const BEHIND = { cache: 'dead', db: 'dead', q0: 'dead', qdb: 'dead' }

export function evaluate(test, fixed) {
  const copies = fixed.traffic || fixed.server
  const pass = test === 'traffic' ? fixed.traffic : test === 'server' ? copies || fixed.zone : test === 'zone' ? fixed.zone : true
  const d = { app: '', copies, zone: '', flows: {} }
  if (test === 'traffic') {
    d.app = pass ? 'ok' : 'full'
    d.flows = { in: 'busy', lbapp: pass ? 'busy' : 'stuck' }
  }
  if (test === 'server') {
    d.app = pass ? 'ok' : 'down'
    if (!pass) d.flows = { lbapp: 'stuck', ...BEHIND }
  }
  if (test === 'zone') {
    d.zone = pass ? 'fixed' : 'lost'
    d.flows = { lbapp: pass ? 'dead' : 'stuck', ...BEHIND }
  }
  return { d, pass, head: !test ? '' : pass ? 'Accepted' : 'Not accepted', text: test ? WORDS[test][+pass] : 'Normal load: every request gets through. Flip a switch to break it. Demo: the real judge runs far more checks.' }
}
