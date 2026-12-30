import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ClipboardPaste, ScanLine, X } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { detectLanguage, LANGUAGE_NAMES } from '../lib/detectLanguage'
import { localDigits } from '../lib/i18n'

export const MAX_CHARS = 2000

export default function ScanBox({ value, onChange, onSubmit, loading }) {
  const { lang, t } = useApp()
  const [step, setStep] = useState(0)
  const detected = useMemo(() => detectLanguage(value), [value])

  useEffect(() => {
    if (!loading) return undefined
    setStep(0)
    const id = setInterval(() => setStep((s) => Math.min(s + 1, t.scanSteps.length - 1)), 380)
    return () => clearInterval(id)
  }, [loading, t.scanSteps.length])

  async function paste() {
    try {
      const text = await navigator.clipboard.readText()
      if (text) onChange(text.slice(0, MAX_CHARS))
    } catch {
      // Clipboard reading can be blocked; the user can still paste by hand.
    }
  }

  const over = value.length > MAX_CHARS

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (value.trim() && !over && !loading) onSubmit()
      }}
      className="rounded-2xl border border-line bg-panel shadow-panel"
    >
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
        <label htmlFor="sms" className="text-sm font-semibold">{t.boxLabel}</label>
        <AnimatePresence>
          {detected && (
            <motion.span
              key={detected}
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 18 }}
              className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent-ink"
            >
              {t.detected}: {LANGUAGE_NAMES[detected][lang]}
            </motion.span>
          )}
        </AnimatePresence>
        <div className="ml-auto flex gap-1">
          <button type="button" onClick={paste} className="flex h-9 items-center gap-1.5 rounded-md px-2.5 text-sm text-muted hover:bg-panel-2 hover:text-ink">
            <ClipboardPaste size={15} aria-hidden="true" /> {t.paste}
          </button>
          <button
            type="button"
            onClick={() => onChange('')}
            disabled={!value}
            className="flex h-9 items-center gap-1.5 rounded-md px-2.5 text-sm text-muted hover:bg-panel-2 hover:text-ink disabled:opacity-40"
          >
            <X size={15} aria-hidden="true" /> {t.clear}
          </button>
        </div>
      </div>

      <div className="relative overflow-hidden">
        <textarea
          id="sms"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) e.currentTarget.form.requestSubmit()
          }}
          placeholder={t.boxPlaceholder}
          rows={6}
          readOnly={loading}
          className="block min-h-44 w-full resize-y bg-transparent px-4 py-4 text-[16px] leading-7 outline-none placeholder:text-muted/70"
        />
        {loading && <div className="scan-sweep pointer-events-none absolute inset-x-0 top-0 h-1/4" aria-hidden="true" />}
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3">
        <span className={`text-sm tabular-nums ${over ? 'font-semibold text-accent-ink' : 'text-muted'}`}>
          {localDigits(value.length, lang)} / {localDigits(MAX_CHARS.toLocaleString('en'), lang)} {t.characters}
        </span>
        {loading && (
          <span className="flex items-center gap-2 text-sm text-accent-ink">
            <span className="blink h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
            {t.scanSteps[step]}
          </span>
        )}
        <motion.button
          type="submit"
          whileTap={{ scale: 0.94 }}
          whileHover={{ scale: 1.03 }}
          transition={{ type: 'spring', stiffness: 500, damping: 15 }}
          disabled={!value.trim() || over || loading}
          className="ml-auto flex min-h-11 items-center gap-2 rounded-lg bg-accent-strong px-5 font-semibold text-white shadow-[0_6px_20px_rgb(226_75_74/0.35)] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
        >
          <ScanLine size={18} aria-hidden="true" className={loading ? 'animate-pulse' : ''} />
          {loading ? t.analyzing : t.analyze}
        </motion.button>
      </div>
    </form>
  )
}
