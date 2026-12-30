import { useEffect, useState } from 'react'
import { PREVIEW } from './api'

// Two pages only, so a tiny router is enough. The live site uses real paths
// (vercel.json sends every path to index.html). The standalone preview uses
// the URL hash instead.
const PAGES = { '/': 'scanner', '/tips': 'tips' }

function current() {
  if (PREVIEW) return window.location.hash === '#tips' ? 'tips' : 'scanner'
  return PAGES[window.location.pathname.replace(/\/$/, '') || '/'] || 'scanner'
}

export function hrefFor(page) {
  if (PREVIEW) return page === 'tips' ? '#tips' : '#scanner'
  return page === 'tips' ? '/tips' : '/'
}

export function navigate(page) {
  if (PREVIEW) {
    window.location.hash = page === 'tips' ? 'tips' : 'scanner'
  } else {
    window.history.pushState({}, '', hrefFor(page))
    window.dispatchEvent(new PopStateEvent('popstate'))
  }
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

export function usePage() {
  const [page, setPage] = useState(current)
  useEffect(() => {
    const update = () => setPage(current())
    window.addEventListener('popstate', update)
    window.addEventListener('hashchange', update)
    return () => {
      window.removeEventListener('popstate', update)
      window.removeEventListener('hashchange', update)
    }
  }, [])
  return page
}
