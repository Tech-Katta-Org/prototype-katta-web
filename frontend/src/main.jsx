import { createRoot } from 'react-dom/client'
import * as api from './api.js'
import { App } from './App.jsx'
import './styles.css'

// VITE_API_BASE is the API's origin when it is not the page's own (the hosted build); empty means same origin, which the
// dev proxy serves. Every call uses credentials: 'include' (api.js), which a cross-origin API must allow by CORS.
api.configure({ base: import.meta.env.VITE_API_BASE || '' })

createRoot(document.getElementById('root')).render(<App />)
