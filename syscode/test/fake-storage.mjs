// Why: Node has no usable localStorage for these tests, and they need one that can also refuse
export function fakeStorage(initial = {}) {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
    key: (i) => [...data.keys()][i] ?? null,
    get length() {
      return data.size
    },
  }
}

// Why a getter: a blocked browser throws on the mere access to localStorage
export function useStorage(get) {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get })
}
