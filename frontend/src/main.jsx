import { createRoot } from 'react-dom/client'
import * as api from './api.js'
import { App } from './App.jsx'
import { watchReleases } from './release.js'
// Self-hosted variable fonts (no Google Fonts request, FRONTEND.md 3.9); the browser fetches only the subsets a page uses
import '@fontsource-variable/instrument-sans/wght.css'
import '@fontsource-variable/source-serif-4/wght.css'
import '@fontsource-variable/geist-mono/wght.css'
import './styles/tokens.css'
import './styles/shell.css'
import './styles/app.css'
import './styles/problem.css'
import './styles/pages.css'
import './styles/article-body.css'
import './styles/lesson.css'
import './styles/landing.css'
import './styles/profile.css'
import './styles/side.css'

// VITE_API_BASE is the API's origin when it is not the page's own (the hosted build); empty means same origin, which the
// dev proxy serves. Every call uses credentials: 'include' (api.js), which a cross-origin API must allow by CORS.
api.configure({ base: import.meta.env.VITE_API_BASE || '' })

// before the first render, so the very first lazy page is covered
watchReleases()

createRoot(document.getElementById('root')).render(<App />)
