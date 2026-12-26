// compiled: Run, Submit in the browser and "Send a request" of a design in C++: its files are compiled on the server, then the worker runs the programs.
// The compiler and the runner are injected, so these rules are tested without either.

// A judging that ended at the compiler. Why the judge's own shape: the page and a contest treat it as a Python file that does not build
export const compileResult = (errors) => ({ verdict: 'Compile Error', stage: 'build', results: [], notWritten: [], errors: errors.map((e) => ({ kind: 'cpp', verdict: 'Compile Error', ...e })) })

// compile({ canvas, files }) -> { ok, programs } or { ok: false, errors }; it rejects with kind 'compiler' and a sentence when it cannot be reached.
// Returns the runner's { call, stop } with the compiling in front
export const createCompiledCall = ({ runner, compile }) => {
  let waiting = new AbortController()
  return {
    async call(message, onStep) {
      // main.py is made from the drawing and stays Python, so it needs no program
      if (message.t === 'main') return runner.call(message, onStep)
      const { signal } = waiting
      onStep?.({ compiling: true })
      // Why a race: the server cannot be stopped, and the page must not wait for it after Stop
      const stopped = new Promise((_, reject) => signal.addEventListener('abort', () => reject(Object.assign(new Error(), { kind: 'stopped' }))))
      const made = await Promise.race([compile({ canvas: message.canvas, files: message.files }), stopped])
      if (!made.ok) return message.t === 'send' ? { ok: false, ...compileResult(made.errors) } : compileResult(made.errors)
      onStep?.(null)
      return runner.call({ ...message, programs: made.programs }, onStep)
    },
    stop() {
      waiting.abort()
      waiting = new AbortController()
      runner.stop()
    },
  }
}
