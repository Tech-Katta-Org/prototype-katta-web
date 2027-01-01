// Why this file: renovate shares our origin and storage can be blocked, full or hand-edited, so every access goes through one place that never throws

// every key starts with this, so nothing of ours can collide with renovate's
export const PREFIX = 'syscode.v1.'

// the insides of the latest run (designs.js): up to 1.5 MB that can be had again by running again
export const CACHE = 'build.inside'

// Why: plain strings (the look) are read before first paint by index.html, so they are stored without JSON
export function readText(key, valid, fallback) {
  try {
    // even touching window.localStorage throws when storage is blocked, hence inside the try
    const value = localStorage.getItem(PREFIX + key)
    return value !== null && valid(value) ? value : fallback
  } catch {
    return fallback
  }
}

// Why the boolean: the screen must not claim something was saved when storage is full or blocked
export function writeText(key, text) {
  try {
    localStorage.setItem(PREFIX + key, text)
    return true
  } catch {
    // Why here, where every write goes: the one large cache must be given up before any work of the reader is refused
    if (key === CACHE) return false
    try {
      if (localStorage.getItem(PREFIX + CACHE) === null) return false
      localStorage.removeItem(PREFIX + CACHE)
      localStorage.setItem(PREFIX + key, text)
      return true
    } catch {
      return false
    }
  }
}

// Why: structured values are untrusted, so broken JSON or a wrong shape gives the fallback instead of a blank page
export function read(key, valid, fallback) {
  const text = readText(key, () => true, null)
  if (text === null) return fallback
  try {
    const value = JSON.parse(text)
    return valid(value) ? value : fallback
  } catch {
    return fallback
  }
}

// Why: the JSON side of writeText, with the same promise
export function write(key, value) {
  try {
    return writeText(key, JSON.stringify(value))
  } catch {
    return false
  }
}

// Why: notes, submissions and drawings have one key per problem, so finding them means listing the keys
export function keys() {
  try {
    return Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i))
      .filter((key) => key.startsWith(PREFIX))
      .map((key) => key.slice(PREFIX.length))
  } catch {
    return []
  }
}

// Why the boolean: loading a file must know that the old data really went
export function remove(key) {
  try {
    localStorage.removeItem(PREFIX + key)
    return true
  } catch {
    return false
  }
}
