import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Copy, ImageDown, RotateCcw, X } from 'lucide-react'
import ReportCard from './ReportCard'
import { useApp } from '../context/AppContext'
import { localDigits } from '../lib/i18n'

export function buildSummary(message, result, lang, t) {
  const reasons = result.reasons.filter((r) => r.severity !== 'safe').slice(0, 3)
  const lines = [
    t.summaryHeader,
    `${t.summaryVerdict}: ${result.verdict_label[lang]} (${localDigits(result.risk_score, lang)}%)`,
    `${t.summaryType}: ${result.category[lang]}`,
    '',
    `"${message.length > 200 ? `${message.slice(0, 197)}...` : message}"`,
  ]
  if (reasons.length) {
    lines.push('', `${t.summaryWhy}:`, ...reasons.map((r) => `- ${r.title[lang]}`))
  }
  lines.push('', `${t.summaryDo}:`, ...result.advice[lang].slice(0, 3).map((a) => `- ${a}`))
  lines.push('', `${t.summaryHelp}: ${result.helplines.map((h) => `${lang === 'bn' ? h.name_bn : h.name} ${localDigits(h.number, lang)}`).join(', ')}`)
  return lines.join('\n')
}

const button = 'flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors'

export default function ShareActions({ message, result, onReset }) {
  const { lang, t } = useApp()
  const [copied, setCopied] = useState(false)
  const [image, setImage] = useState(null)
  const [busy, setBusy] = useState(false)
  const cardRef = useRef(null)

  async function copy() {
    try {
      await navigator.clipboard.writeText(buildSummary(message, result, lang, t))
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  async function saveImage() {
    if (!cardRef.current) return
    setBusy(true)
    try {
      // Loaded only when needed, so it does not slow down the first visit.
      const { toPng } = await import('html-to-image')
      const url = await toPng(cardRef.current, { pixelRatio: 1, cacheBust: true, width: 1080, height: 1350 })
      setImage(url)
      const a = document.createElement('a')
      a.href = url
      a.download = `scam-sms-shield-${result.risk_score}.png`
      a.click()
    } catch {
      setImage(null)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={copy} className={`${button} border border-line bg-panel hover:border-accent`}>
          {copied ? <Check size={16} className="text-safe" /> : <Copy size={16} />}
          {copied ? t.copied : t.copySummary}
        </button>
        <button type="button" onClick={saveImage} disabled={busy} className={`${button} border border-line bg-panel hover:border-accent disabled:opacity-60`}>
          <ImageDown size={16} />
          {t.downloadImage}
        </button>
        <button type="button" onClick={onReset} className={`${button} bg-accent-strong text-white hover:brightness-90`}>
          <RotateCcw size={16} />
          {t.scanAnother}
        </button>
      </div>

      {createPortal(
        <div aria-hidden="true" style={{ position: 'fixed', left: -12000, top: 0, pointerEvents: 'none' }}>
          <ReportCard ref={cardRef} message={message} result={result} lang={lang} />
        </div>,
        document.body,
      )}

      <AnimatePresence>
        {image && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
            onClick={() => setImage(null)}
          >
            <motion.div
              initial={{ scale: 0.85, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 18 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-line bg-panel p-4 shadow-panel"
              role="dialog"
              aria-modal="true"
            >
              <div className="mb-3 flex items-start gap-3">
                <p className="text-sm text-muted">{t.imageReady}</p>
                <button type="button" onClick={() => setImage(null)} aria-label={t.close} className="ml-auto rounded-md p-1 hover:bg-panel-2">
                  <X size={18} />
                </button>
              </div>
              <img src={image} alt={result.verdict_label[lang]} className="w-full rounded-lg border border-line" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
