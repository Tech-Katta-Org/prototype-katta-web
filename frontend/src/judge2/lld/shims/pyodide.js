// What `require('pyodide')` gets in the browser bundle: nothing. Why: the worker loads Pyodide from our own site (worker.js) and hands it to the judge;
// env/pyodideNode.js asks for the npm package only in Node.
export const loadPyodide = () => {
  throw new Error('the worker loads Pyodide itself')
}
export default { loadPyodide }
