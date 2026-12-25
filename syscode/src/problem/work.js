// Why a context and not a second use(): a contest gives the same workspace other save and Submit functions, and a global swap could send a
// late save of one page to the other source
import { createContext, useContext } from 'react'
import * as backend from '../backend/index.js'
import { store } from '../progress.js'

// Why the namespace itself: its names are live bindings, which the account swaps before the first screen. `submitted` reloads what a Submit changes
export const WorkContext = createContext({ backend, submitted: () => store.load() })
export const useWork = () => useContext(WorkContext)
