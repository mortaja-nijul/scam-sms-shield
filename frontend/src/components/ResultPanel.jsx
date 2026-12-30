import { useRef, useState } from 'react'
import { motion } from 'motion/react'
import { ShieldAlert, ShieldCheck, ShieldX, Lock } from 'lucide-react'
import RiskGauge, { VERDICT_COLORS } from './RiskGauge'
import HighlightedMessage from './HighlightedMessage'
import ReasonCard from './ReasonCard'
import Helplines from './Helplines'
import ShareActions from './ShareActions'
import { useApp } from '../context/AppContext'
import { localDigits } from '../lib/i18n'

const VERDICT_ICONS = { SAFE: ShieldCheck, SUSPICIOUS: ShieldAlert, 'HIGH RISK SCAM': ShieldX }

function Panel({ title, children, className = '' }) {
  return (
    <section className={`rounded-2xl border border-line bg-panel p-5 shadow-panel ${className}`}>
      {title && <h3 className="mb-3 text-sm font-semibold text-muted">{title}</h3>}
      {children}
    </section>
  )
}

function LayerRow({ label, value, fill, tone }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-right text-muted">{value}</span>
      </div>
      {fill !== undefined && (
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-panel-2">
          <motion.div
            className="h-full rounded-full"
            style={{ background: tone }}
            initial={{ width: 0 }}
            animate={{ width: `${Math.round(fill * 100)}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.3 }}
          />
        </div>
      )}
    </div>
  )
}

export default function ResultPanel({ message, result, onReset }) {
  const { lang, t } = useApp()
  const [active, setActive] = useState(null)
  const cardRefs = useRef({})
  const color = VERDICT_COLORS[result.verdict]
  const Icon = VERDICT_ICONS[result.verdict]
  const { ml, rules, llm } = result.layers

  function pick(reasonId) {
    const id = reasonId === 'personal_number' ? 'personal_number_contact' : reasonId
    setActive(id)
    cardRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 200, damping: 22 }}
      className="grid gap-5 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]"
      aria-live="polite"
    >
      <div className="flex flex-col gap-5">
        <Panel>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-muted">{t.verdictTitle}</h3>
            <span className="rounded-full border border-line px-2.5 py-0.5 text-xs font-medium text-muted">
              {t.language}: {result.language[lang]}
            </span>
          </div>
          <RiskGauge score={result.risk_score} verdict={result.verdict} lang={lang} />
          <motion.div
            initial={{ scale: 0.4, opacity: 0, rotate: -6 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 12, delay: 0.55 }}
            className="mx-auto mt-3 flex w-fit items-center gap-2 rounded-full px-4 py-2 text-lg font-extrabold text-white"
            style={{ background: color, color: result.verdict === 'SAFE' || result.verdict === 'SUSPICIOUS' ? '#0d1117' : '#fff' }}
          >
            <Icon size={22} aria-hidden="true" />
            {result.verdict_label[lang]}
          </motion.div>
          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg bg-panel-2 p-3">
              <dt className="text-muted">{t.riskScore}</dt>
              <dd className="mt-0.5 text-lg font-bold tabular-nums">{localDigits(result.risk_score, lang)}%</dd>
            </div>
            <div className="rounded-lg bg-panel-2 p-3">
              <dt className="text-muted">{t.category}</dt>
              <dd className="mt-0.5 font-bold leading-snug">{result.category[lang]}</dd>
            </div>
          </dl>
        </Panel>

        <Panel title={t.layersTitle}>
          <div className="flex flex-col gap-4">
            <LayerRow
              label={t.layerMl}
              value={`${localDigits(Math.round(ml.scam_probability * 100), lang)}% ${t.layerMlText}`}
              fill={ml.scam_probability}
              tone="var(--accent)"
            />
            <LayerRow
              label={t.layerRules}
              value={rules.fired.length ? `${localDigits(rules.fired.length, lang)} ${t.layerRulesSome}` : t.layerRulesNone}
              fill={rules.score}
              tone="var(--warn)"
            />
            <LayerRow label={t.layerLlm} value={llm.used ? `${t.layerLlmUsed} (${llm.provider})` : t.layerLlmOff} />
            <p className="text-xs text-muted">
              {t.processedIn} {localDigits(result.processing_ms, lang)} ms · v{result.engine_version}
            </p>
          </div>
        </Panel>
      </div>

      <div className="flex flex-col gap-5">
        <Panel title={result.highlights.length ? t.highlightedTitle : null}>
          {result.highlights.length > 0 ? (
            <>
              <HighlightedMessage
                message={message}
                highlights={result.highlights}
                reasons={result.reasons}
                active={active}
                onPick={pick}
              />
              <p className="mt-2 text-xs text-muted">{t.highlightedHint}</p>
            </>
          ) : (
            <p className="whitespace-pre-wrap break-words rounded-xl border border-line bg-panel-2 p-4 leading-7">{message}</p>
          )}
          <h3 className="mb-3 mt-6 text-sm font-semibold text-muted">{t.reasonsTitle}</h3>
          <ul className="flex flex-col gap-3">
            {result.reasons.map((reason, i) => (
              <ReasonCard
                key={reason.id}
                ref={(el) => (cardRefs.current[reason.id] = el)}
                reason={reason}
                index={i}
                active={active === reason.id}
              />
            ))}
          </ul>
        </Panel>

        <div className="grid gap-5 xl:grid-cols-2">
          <Panel title={t.adviceTitle}>
            <ul className="flex flex-col gap-2.5">
              {result.advice[lang].map((a) => (
                <li key={a} className="flex gap-2.5 text-[15px] leading-relaxed">
                  <span className="mt-2 h-2 w-2 shrink-0 rounded-full" style={{ background: color }} aria-hidden="true" />
                  {a}
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title={t.helplinesTitle}>
            <Helplines helplines={result.helplines} />
          </Panel>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm text-muted">
            <Lock size={14} aria-hidden="true" />
            {result.privacy[lang]}
          </p>
          <ShareActions message={message} result={result} onReset={onReset} />
        </div>
      </div>
    </motion.div>
  )
}
