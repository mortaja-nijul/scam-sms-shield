import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { STRINGS } from '../lib/i18n'

const AppContext = createContext(null)

function readSetting(key, fallback) {
  try {
    return localStorage.getItem(key) || fallback
  } catch {
    return fallback
  }
}

function writeSetting(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Settings are a convenience only.
  }
}

export function AppProvider({ children }) {
  const [lang, setLang] = useState(() => readSetting('sss-lang', 'en'))
  const [theme, setTheme] = useState(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light',
  )

  useEffect(() => {
    document.documentElement.lang = lang
    writeSetting('sss-lang', lang)
  }, [lang])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0d1117' : '#f6f8fa')
    writeSetting('sss-theme', theme)
  }, [theme])

  const toggleLang = useCallback(() => setLang((l) => (l === 'en' ? 'bn' : 'en')), [])
  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), [])

  const value = useMemo(
    () => ({ lang, theme, t: STRINGS[lang], toggleLang, toggleTheme }),
    [lang, theme, toggleLang, toggleTheme],
  )
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  return useContext(AppContext)
}
