import { forwardRef } from 'react'
import { motion } from 'motion/react'
import { ShieldCheck, TriangleAlert, Cpu, Link2 } from 'lucide-react'
import { useApp } from '../context/AppContext'

const TONES = {
  high: 'border-accent/50 bg-accent-soft',
  medium: 'border-warn/50 bg-warn-soft',
  low: 'border-line bg-panel-2',
  safe: 'border-safe/40 bg-safe-soft',
}

const ICON_TONES = { high: 'text-accent-ink', medium: 'text-warn', low: 'text-muted', safe: 'text-safe' }

const ReasonCard = forwardRef(function ReasonCard({ reason, index, active }, ref) {
  const { lang, t } = useApp()
  const other = lang === 'en' ? 'bn' : 'en'
  const Icon = reason.severity === 'safe' ? ShieldCheck : reason.source === 'ml' ? Cpu : reason.id.startsWith('link_') ? Link2 : TriangleAlert
  return (
    <motion.li
      ref={ref}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25 + index * 0.07, type: 'spring', stiffness: 260, damping: 20 }}
      className={`rounded-xl border p-4 transition-shadow ${TONES[reason.severity] || TONES.low} ${
        active ? 'ring-2 ring-accent' : ''
      }`}
    >
      <div className="flex gap-3">
        <Icon size={20} className={`mt-0.5 shrink-0 ${ICON_TONES[reason.severity]}`} aria-hidden="true" />
        <div className="min-w-0">
          <h4 className="font-semibold leading-snug">{reason.title[lang]}</h4>
          <p className="mt-1 text-[15px] leading-relaxed text-ink/90">{reason.explanation[lang]}</p>
          <p className={`mt-2 text-sm leading-relaxed text-muted ${other === 'bn' ? 'bn' : ''}`} lang={other}>
            {reason.explanation[other]}
          </p>
          {reason.evidence.length > 0 && (
            <p className="mt-2 flex flex-wrap items-center gap-1.5 text-sm">
              <span className="text-muted">{t.evidence}:</span>
              {reason.evidence.slice(0, 4).map((e) => (
                <code key={e} className="break-all rounded bg-panel px-1.5 py-0.5 text-[13px] text-ink ring-1 ring-line">
                  {e.length > 48 ? `${e.slice(0, 45)}…` : e}
                </code>
              ))}
            </p>
          )}
        </div>
      </div>
    </motion.li>
  )
})

export default ReasonCard
