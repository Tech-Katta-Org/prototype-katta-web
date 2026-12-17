// The one place that names the worker file, because Vite only bundles a worker when `new Worker(new URL(...))` is written literally.
// Why a module worker: the worker imports the judge core and a JSON file, which the classic (importScripts) kind cannot.
export const makeBrowserWorker = () => new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })
