// Why a kit: shapes are shared inside one scene and freed with it, so closing a view leaves nothing on the GPU

export function makeKit() {
  const made = new Map()
  // Why: the same shape is asked for many times and must exist once
  const geo = (key, make) => made.get(key) ?? made.set(key, make()).get(key)
  const dispose = () => {
    for (const g of made.values()) g.dispose()
    made.clear()
  }
  return { geo, dispose }
}
