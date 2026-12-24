// Why one fixed design: a picture of the day's own design would give the answer away. Why its own file: the 3D banner and the line drawing must show the same design

// Why 5.8 document units: at less, a server covers the arrow of its neighbour and the arrows read as stubs
const STEP = 5.8
// Why (col, row): the camera looks along the diagonal, so x+ goes down-right on screen and z- up-right; this turns "across, down" into floor places once
const part = (id, component, col, row) => ({ id, component, pos: [(STEP * (col + row)) / 2, 0, (-STEP * (col - row)) / 2] })

export const NEUTRAL = {
  // left to right as a request travels; every call is one straight diagonal, so no arrow crosses another or runs under a part
  nodes: [
    part('phone', 'client', 1, 0),
    part('laptop', 'client', 1, 2),
    part('cdn', 'cdn', 2, -1),
    part('lb', 'load-balancer', 3, 0),
    part('s1', 'server', 4, -1),
    part('s2', 'server', 4, 1),
    part('cache', 'cache', 5, -2),
    part('db', 'sql-database', 5, 0),
    part('queue', 'queue', 5, 2),
    part('worker', 'worker', 6, 1),
    part('replica', 'sql-database', 7, -2),
    part('files', 'object-storage', 7, 0),
  ],
  groups: [],
  edges: ['phone>cdn', 'cdn>lb', 'laptop>lb', 'lb>s1', 'lb>s2', 's1>cache', 's1>db', 's2>db', 's2>queue', 'queue>worker', 'db>replica', 'worker>files'].map((edge) => {
    const [from, to] = edge.split('>')
    return { from, to }
  }),
}
