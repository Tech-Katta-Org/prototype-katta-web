// Why data: the one system every stop looks at; [component, x, z, size], and arrows as floor corners
export const PARTS = {
  client: ['client', -8, -4, 1.1, 'Client'],
  lb: ['load-balancer', -4, -2, 1.1, 'Load balancer'],
  app: ['server', 0.2, 0, 1.15, 'App server'],
  c1: ['server', -1.4, -0.9, 0.85, ''],
  c2: ['server', 1.8, -1.2, 0.85, ''],
  cache: ['cache', 0.2, -4.2, 1, 'Cache'],
  db: ['sql-database', 4.6, 1.8, 1.15, 'SQL database'],
  queue: ['queue', -4.4, 3, 0.9, 'Queue'],
  appB: ['server', 0.2, 7.2, 1.15, 'App server'],
  dbB: ['sql-database', 4.6, 7.2, 1.1, 'Standby'],
}
export const ROUTES = {
  in: [[-8, -4], [-8, -2], [-4, -2]],
  lbapp: [[-4, -2], [0.2, -2], [0.2, 0]],
  cache: [[0.2, 0], [0.2, -4.2]],
  db: [[0.2, 0], [0.2, 1.8], [4.6, 1.8]],
  q0: [[0.2, 0], [0.2, 3], [-4.4, 3]],
  qdb: [[-4.4, 3], [4.6, 3], [4.6, 1.8]],
  // zone B: its line passes left of the queue
  lbB: [[-4, -2], [-6.4, -2], [-6.4, 7.2], [0.2, 7.2]],
  dbB: [[0.2, 7.2], [4.6, 7.2]],
}
// the answer's way back to the client
export const BACK = [[4.6, 7.2], [4.6, 10.4], [-8, 10.4], [-8, -4]]
export const ZONES = [
  { id: 'a', label: 'Zone A', pos: [-1.3, 0, -1.4], size: [16, 10] },
  { id: 'b', label: 'Zone B', pos: [2.5, 0, 7.5], size: [8.6, 4.6] },
]
