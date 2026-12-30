import { forwardRef } from 'react'
import Logo from './Logo'
import { STRINGS, localDigits } from '../lib/i18n'

const COLORS = { SAFE: '#3fb950', SUSPICIOUS: '#d29922', 'HIGH RISK SCAM': '#e24b4a' }

// A fixed-size card (1080 x 1350, a good size for Facebook and WhatsApp)
// that is turned into a PNG. It uses fixed colours so the image looks the
// same in light and dark mode.
const ReportCard = forwardRef(function ReportCard({ message, result, lang }, ref) {
  const t = STRINGS[lang]
  const color = COLORS[result.verdict]
  const reasons = result.reasons.filter((r) => r.severity !== 'safe').slice(0, 3)
  const shown = reasons.length ? reasons : result.reasons.slice(0, 2)
  const font = lang === 'bn' ? '"Hind Siliguri", "Inter Variable", sans-serif' : '"Inter Variable", "Hind Siliguri", sans-serif'
  const date = new Date().toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <div
      ref={ref}
      style={{
        width: 1080, height: 1350, padding: 72, boxSizing: 'border-box', background: '#0d1117', color: '#e6edf3',
        fontFamily: font, display: 'flex', flexDirection: 'column', gap: 36,
        backgroundImage: 'linear-gradient(to right, rgba(139,148,158,.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(139,148,158,.08) 1px, transparent 1px)',
        backgroundSize: '48px 48px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
        <Logo size={72} />
        <div>
          <div style={{ fontSize: 40, fontWeight: 800 }}>{t.appName}</div>
          <div style={{ fontSize: 26, color: '#8b949e' }}>{t.edition} · {date}</div>
        </div>
      </div>

      <div style={{ background: '#161b22', border: `3px solid ${color}`, borderRadius: 32, padding: 44, display: 'flex', alignItems: 'center', gap: 40 }}>
        <div style={{ fontSize: 150, fontWeight: 900, color, lineHeight: 1, fontFamily: '"Inter Variable", sans-serif' }}>
          {localDigits(result.risk_score, lang)}<span style={{ fontSize: 64 }}>%</span>
        </div>
        <div>
          <div style={{ display: 'inline-block', background: color, color: '#0d1117', fontWeight: 800, fontSize: 40, padding: '10px 26px', borderRadius: 999 }}>
            {result.verdict_label[lang]}
          </div>
          <div style={{ fontSize: 34, marginTop: 18, fontWeight: 600 }}>{result.category[lang]}</div>
          <div style={{ fontSize: 26, marginTop: 6, color: '#8b949e' }}>{t.language}: {result.language[lang]}</div>
        </div>
      </div>

      <div style={{ fontSize: 28, lineHeight: 1.5, color: '#c9d1d9', background: '#1c2128', borderRadius: 24, padding: '28px 36px', maxHeight: 230, overflow: 'hidden' }}>
        “{message.length > 220 ? `${message.slice(0, 217)}…` : message}”
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {shown.map((r) => (
          <div key={r.id} style={{ display: 'flex', gap: 18, alignItems: 'flex-start' }}>
            <div style={{ width: 16, height: 16, borderRadius: 99, background: r.severity === 'safe' ? '#3fb950' : color, marginTop: 14, flex: 'none' }} />
            <div style={{ fontSize: 31, fontWeight: 600, lineHeight: 1.35 }}>{r.title[lang]}</div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 'auto', display: 'flex', flexWrap: 'wrap', gap: 14 }}>
        {result.helplines.slice(0, 4).map((h) => (
          <div key={h.id} style={{ background: '#161b22', border: '2px solid #30363d', borderRadius: 18, padding: '14px 22px', fontSize: 26 }}>
            <span style={{ color: '#8b949e' }}>{lang === 'bn' ? h.name_bn : h.name} </span>
            <b style={{ fontSize: 30 }}>{localDigits(h.number, lang)}</b>
          </div>
        ))}
      </div>
      <div style={{ fontSize: 22, color: '#8b949e' }}>{t.footerDisclaimer}</div>
    </div>
  )
})

export default ReportCard
