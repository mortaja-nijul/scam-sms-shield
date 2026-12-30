import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Lock, TriangleAlert } from 'lucide-react'
import ScanBox, { MAX_CHARS } from '../components/ScanBox'
import SampleChips from '../components/SampleChips'
import HistoryPanel from '../components/HistoryPanel'
import ResultPanel from '../components/ResultPanel'
import { useApp } from '../context/AppContext'
import { analyzeMessage } from '../lib/api'
import { addToHistory, loadHistory, saveHistory } from '../lib/history'
import { SAMPLES } from '../lib/samples'

export default function Scanner() {
  const { t } = useApp()
  const [message, setMessage] = useState('')
  const [checked, setChecked] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [history, setHistory] = useState(loadHistory)
  const resultRef = useRef(null)


  async function run(text) {
    const body = text.trim()
    if (!body || body.length > MAX_CHARS) return
    setLoading(true)
    setError(null)
    setChecked(null)
    try {
      const result = await analyzeMessage(body)
      setChecked({ message: body, result })
      setHistory((items) => addToHistory(items, body, result))
      requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    } catch (err) {
      setError(
        { preview: t.errorPreview, invalid: t.errorTooLong, busy: t.errorBusy }[err.code] || t.errorOffline,
      )
    } finally {
      setLoading(false)
    }
  }

  function reset() {
    setChecked(null)
    setMessage('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
    document.getElementById('sms')?.focus()
  }

  // On wide screens history sits beside the scanner. On phones it moves
  // below the result, so the report shows up right under the message box.
  const historyPanel = (
    <HistoryPanel
      items={history}
      onOpen={(item) => {
        setMessage(item.message)
        setError(null)
        setChecked({ message: item.message, result: item.result })
        requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
      }}
      onClear={() => {
        saveHistory([])
        setHistory([])
      }}
    />
  )

  return (
    <div className="pt-8 sm:pt-12">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
        <div className="flex flex-col gap-6">
          <div>
            <h1 className="text-[34px] font-extrabold leading-[1.08] tracking-tight sm:text-[46px]">{t.heroTitle}</h1>
            <p className="mt-3 max-w-[62ch] text-[16px] leading-relaxed text-muted sm:text-[17px]">{t.heroText}</p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-safe/40 bg-safe-soft px-3 py-1.5 text-sm text-safe">
              <Lock size={14} aria-hidden="true" />
              {t.privacyBadge}
            </p>
          </div>
          <ScanBox value={message} onChange={setMessage} onSubmit={() => run(message)} loading={loading} />
          <SampleChips
            samples={SAMPLES}
            disabled={loading}
            onPick={(s) => {
              setMessage(s.text)
              run(s.text)
            }}
          />
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                role="alert"
                className="flex gap-3 rounded-xl border border-warn/50 bg-warn-soft p-4 text-sm"
              >
                <TriangleAlert size={18} className="shrink-0 text-warn" aria-hidden="true" />
                <div>
                  <p className="font-semibold">{t.errorTitle}</p>
                  <p className="mt-0.5 text-muted">{error}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="hidden lg:block lg:pt-2">{historyPanel}</div>
      </div>

      <div ref={resultRef} className="scroll-mt-24 pt-8">
        {checked && (
          <ResultPanel key={checked.message + checked.result.risk_score} message={checked.message} result={checked.result} onReset={reset} />
        )}
      </div>
      <div className="mt-8 lg:hidden">{historyPanel}</div>
    </div>
  )
}
