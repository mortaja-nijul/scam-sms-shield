import { motion } from 'motion/react'
import { useApp } from '../context/AppContext'

export default function SampleChips({ samples, onPick, disabled }) {
  const { lang, t } = useApp()
  return (
    <div>
      <h2 className="mb-2.5 text-sm font-semibold text-muted">{t.samplesTitle}</h2>
      <div className="flex flex-wrap gap-2">
        {samples.map((s, i) => (
          <motion.button
            key={s.id}
            type="button"
            disabled={disabled}
            onClick={() => onPick(s)}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 * i, type: 'spring', stiffness: 300, damping: 20 }}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.95 }}
            className="flex min-h-10 items-center gap-2 rounded-full border border-line bg-panel px-3.5 text-sm hover:border-accent disabled:opacity-50"
          >
            <span
              className={`h-2 w-2 rounded-full ${s.kind === 'safe' ? 'bg-safe' : 'bg-accent'}`}
              aria-hidden="true"
            />
            {s.label[lang]}
          </motion.button>
        ))}
      </div>
    </div>
  )
}
