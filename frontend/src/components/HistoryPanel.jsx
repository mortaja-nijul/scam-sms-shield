import { History, Trash2 } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { VERDICT_COLORS } from './RiskGauge'
import { localDigits } from '../lib/i18n'

export default function HistoryPanel({ items, onOpen, onClear }) {
  const { lang, t } = useApp()
  const fmt = new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', {
    day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
  })
  return (
    <aside className="rounded-2xl border border-line bg-panel shadow-panel">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <History size={16} className="text-muted" aria-hidden="true" />
        <h2 className="text-sm font-semibold">{t.historyTitle}</h2>
        {items.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="ml-auto flex h-8 items-center gap-1 rounded-md px-2 text-xs text-muted hover:bg-panel-2 hover:text-accent"
          >
            <Trash2 size={13} aria-hidden="true" /> {t.historyClear}
          </button>
        )}
      </div>
      {items.length === 0 ? (
        <p className="px-4 py-6 text-sm text-muted">{t.historyEmpty}</p>
      ) : (
        <ul className="max-h-[420px] divide-y divide-line overflow-y-auto">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onOpen(item)}
                className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-panel-2"
              >
                <span
                  className="mt-0.5 w-11 shrink-0 rounded-md py-1 text-center text-xs font-bold tabular-nums"
                  style={{ background: VERDICT_COLORS[item.result.verdict], color: item.result.verdict === 'HIGH RISK SCAM' ? '#fff' : '#0d1117' }}
                >
                  {localDigits(item.result.risk_score, lang)}%
                </span>
                <span className="min-w-0">
                  <span className="line-clamp-2 text-sm leading-snug">{item.message}</span>
                  <span className="mt-0.5 block text-xs text-muted">
                    {item.result.category[lang]} · {fmt.format(new Date(item.at))}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="border-t border-line px-4 py-2.5 text-xs text-muted">{t.historyNote}</p>
    </aside>
  )
}
