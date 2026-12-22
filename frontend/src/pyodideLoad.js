// Loading Pyodide in the worker, from our own origin (FRONTEND.md 12.2), with a progress figure. Kept apart from the worker's message handling so
// the byte counting can be unit-tested with a fake fetch.

// Why a prefetch: loadPyodide has no progress callback. Reading each file once here, counting the bytes, leaves them in the browser's HTTP cache, so
// loadPyodide's own requests are answered from it and the reader's wait is shown as a figure instead of a silent pause.
// base: the folder URL (ends in "/"); onProgress(0..1) is called as bytes arrive; doFetch is injectable for tests.
export const prefetchPyodide = async (base, onProgress, doFetch = fetch) => {
  // Why a manifest of decoded sizes: the host may compress the files, so Content-Length is not the number of bytes the reader sees, and a figure over 100 % would look broken
  const manifestRes = await doFetch(new URL('manifest.json', base))
  if (!manifestRes.ok) throw new Error(`Python files not found (${manifestRes.status})`)
  const { files } = await manifestRes.json()
  const total = files.reduce((sum, f) => sum + f.bytes, 0)
  let loaded = 0
  await Promise.all(
    files.map(async (f) => {
      const res = await doFetch(new URL(f.name, base))
      if (!res.ok || !res.body) throw new Error(`Could not load ${f.name} (${res.status})`)
      const reader = res.body.getReader()
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        loaded += value.length
        onProgress(Math.min(loaded / total, 1))
      }
    }),
  )
  onProgress(1)
}
