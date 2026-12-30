import { Phone } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { localDigits } from '../lib/i18n'

export default function Helplines({ helplines }) {
  const { lang } = useApp()
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
      {helplines.map((h) => (
        <li key={h.id}>
          <a
            href={`tel:${h.number}`}
            className="flex min-h-11 items-center gap-2.5 rounded-lg border border-line bg-panel-2 px-3 py-2 hover:border-accent"
          >
            <Phone size={16} className="shrink-0 text-accent-ink" aria-hidden="true" />
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm text-muted">{lang === 'bn' ? h.name_bn : h.name}</span>
              <span className="block text-lg font-bold tabular-nums">{localDigits(h.number, lang)}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}
