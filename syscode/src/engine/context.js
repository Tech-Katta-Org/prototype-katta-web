// Why a context: the canvas and its card are shared with other pages, and only the new judge's page gives its parts names, settings and code
import { createContext } from 'react'

// null, or { prepare, nameOf, added, names, settings, set, rename, files, problems, open, show }; see EngineProblem.jsx
export const EngineContext = createContext(null)
