import { Moon, Sun, Languages } from 'lucide-react'
import Logo from './Logo'
import { useApp } from '../context/AppContext'
import { hrefFor, navigate } from '../lib/router'

function NavLink({ page, active, children }) {
  return (
    <a
      href={hrefFor(page)}
      onClick={(e) => {
        e.preventDefault()
        navigate(page)
      }}
      aria-current={active ? 'page' : undefined}
      className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
        active ? 'bg-panel-2 text-ink' : 'text-muted hover:text-ink'
      }`}
    >
      {children}
    </a>
  )
}

export default function Header({ page }) {
  const { t, theme, toggleLang, toggleTheme } = useApp()
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-3 px-4 sm:px-6">
        <a
          href={hrefFor('scanner')}
          onClick={(e) => {
            e.preventDefault()
            navigate('scanner')
          }}
          className="flex min-w-0 items-center gap-2.5"
        >
          <Logo />
          <span className="leading-tight">
            <span className="block truncate text-[15px] font-bold tracking-tight">{t.appName}</span>
            <span className="hidden text-xs text-muted min-[380px]:block">{t.edition}</span>
          </span>
        </a>
        <nav className="ml-auto hidden items-center gap-1 sm:flex">
          <NavLink page="scanner" active={page === 'scanner'}>{t.navScanner}</NavLink>
          <NavLink page="tips" active={page === 'tips'}>{t.navTips}</NavLink>
        </nav>
        <div className="ml-auto flex items-center gap-2 sm:ml-2">
          <button
            type="button"
            onClick={toggleLang}
            aria-label={t.switchLangLabel}
            className="flex h-10 items-center gap-1.5 rounded-lg border border-line bg-panel px-3 text-sm font-semibold hover:border-accent"
          >
            <Languages size={16} aria-hidden="true" />
            <span className={t.switchLang === 'বাংলা' ? 'bn' : ''}>{t.switchLang}</span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? t.themeLight : t.themeDark}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-panel hover:border-accent"
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </div>
      <nav className="flex gap-1 border-t border-line px-4 py-1.5 sm:hidden">
        <NavLink page="scanner" active={page === 'scanner'}>{t.navScanner}</NavLink>
        <NavLink page="tips" active={page === 'tips'}>{t.navTips}</NavLink>
      </nav>
    </header>
  )
}
