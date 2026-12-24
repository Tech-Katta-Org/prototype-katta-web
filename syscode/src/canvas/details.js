// Why this file: the services' search words, summaries and links are not in the first download; they are fetched when first needed
import { useEffect, useSyncExternalStore } from 'react'

// Why a maker: the tests give it a load that fails
export function makeLoader(load) {
  let got = null
  let waiting = null
  const listeners = new Set()
  return {
    get: () => got,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    // Why the failure is swallowed and forgotten: titles work without these words, and the next need tries again
    load() {
      waiting ??= load()
        .then((module) => {
          got = module.default
          listeners.forEach((listener) => listener())
        })
        .catch(() => {
          waiting = null
        })
      return waiting
    },
  }
}

const loader = makeLoader(() => import('../data/services.js'))

// null until they have arrived; asked for while `wanted` is true of something, and again when it changes, so a failed load is retried
export function useDetails(wanted) {
  const details = useSyncExternalStore(loader.subscribe, loader.get)
  useEffect(() => {
    if (wanted && !details) loader.load()
  }, [wanted])
  return details
}
