// Why given `request`: the account's one http helper keeps the cookie, time limit and error shape; reads work signed out too
const at = (id) => `/v1/contests/${encodeURIComponent(id)}`

export const contestApi = (request) => ({
  list: () => request('GET', '/v1/contests'),
  // the signed-in reader's own runs over all contests
  mine: () => request('GET', '/v1/contests/mine'),
  get: (id) => request('GET', at(id)),
  join: (id, name) => request('POST', `${at(id)}/join`, { body: { name } }),
  virtual: (id, name) => request('POST', `${at(id)}/virtual`, { body: { name } }),
  ranking: (id, page) => request('GET', `${at(id)}/ranking`, { query: { page } }),
})
