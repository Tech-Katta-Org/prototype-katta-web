import { useEffect, useState } from 'react'
import { BASE } from './base.js'
import { store } from './progress.js'
import { href, redirect } from './router.js'

// Why one place: '/' shows the landing page to a newcomer and the list to everyone else, and neither may flash while that is unknown
export function useHome(page) {
  const [tried, setTried] = useState(null)

  useEffect(() => {
    if (page !== 'home') return setTried(null)
    // old links to the list carried their search on '/'
    if (location.search) return redirect(href('/problems') + location.search)
    let here = true
    const go = (yes) => {
      if (!here || location.pathname.replace(/\/?$/, '/') !== BASE) return
      // a failed read goes to the list, which says what failed
      yes ? redirect(href('/problems')) : setTried(false)
    }
    store.hasTried().then(go, () => go(true))
    return () => {
      here = false
    }
  }, [page])

  if (page === 'about') return 'landing'
  if (page !== 'home') return 'other'
  return tried === false ? 'landing' : 'wait'
}
