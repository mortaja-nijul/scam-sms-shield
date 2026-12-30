import { useEffect, useState } from 'react'
import { animate, motion, useMotionValue, useSpring, useTransform } from 'motion/react'
import { localDigits } from '../lib/i18n'

export const VERDICT_COLORS = {
  SAFE: 'var(--safe)',
  SUSPICIOUS: 'var(--warn)',
  'HIGH RISK SCAM': 'var(--accent)',
}

// Filled badges carry text, so they use shades and text colours that keep
// at least 4.5:1 contrast in both themes.
export const VERDICT_FILLS = {
  SAFE: { background: 'var(--safe)', color: 'var(--on-safe)' },
  SUSPICIOUS: { background: 'var(--warn)', color: 'var(--on-warn)' },
  'HIGH RISK SCAM': { background: 'var(--accent-strong)', color: '#ffffff' },
}

// Semicircle gauge. The needle springs past the value and settles back,
// which gives the "bold and playful" overshoot.
const R = 80
const CX = 100
const CY = 100
const ARC = Math.PI * R

function polar(angle) {
  const a = (Math.PI * (180 - angle)) / 180
  return [CX + R * Math.cos(a), CY - R * Math.sin(a)]
}

export default function RiskGauge({ score, verdict, lang }) {
  const color = VERDICT_COLORS[verdict] || 'var(--muted)'
  const target = useMotionValue(0)
  const spring = useSpring(target, { stiffness: 140, damping: 9, mass: 0.9 })
  const rotate = useTransform(spring, (v) => -90 + (Math.max(0, Math.min(104, v)) / 100) * 180)
  const dash = useTransform(spring, (v) => `${(Math.max(0, Math.min(100, v)) / 100) * ARC} ${ARC}`)
  const [shown, setShown] = useState(0)

  useEffect(() => {
    target.set(0)
    const id = requestAnimationFrame(() => target.set(score))
    const counter = animate(0, score, { duration: 0.9, ease: 'easeOut', onUpdate: (v) => setShown(Math.round(v)) })
    return () => {
      cancelAnimationFrame(id)
      counter.stop()
    }
  }, [score, target])

  const ticks = [0, 35, 65, 100].map((v) => {
    const [x1, y1] = polar((v / 100) * 180)
    return { v, x1, y1 }
  })

  return (
    <div className="relative mx-auto w-full max-w-[280px]">
      <svg viewBox="0 0 200 118" className="w-full" role="img" aria-label={`Risk ${score}%`}>
        <path d={`M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`} fill="none" stroke="var(--line)" strokeWidth="14" strokeLinecap="round" />
        <path d={`M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${polar(63)[0]} ${polar(63)[1]}`} fill="none" stroke="var(--safe)" strokeOpacity="0.28" strokeWidth="14" strokeLinecap="round" />
        <path d={`M ${polar(63)[0]} ${polar(63)[1]} A ${R} ${R} 0 0 1 ${polar(117)[0]} ${polar(117)[1]}`} fill="none" stroke="var(--warn)" strokeOpacity="0.28" strokeWidth="14" />
        <path d={`M ${polar(117)[0]} ${polar(117)[1]} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`} fill="none" stroke="var(--accent)" strokeOpacity="0.28" strokeWidth="14" strokeLinecap="round" />
        <motion.path
          d={`M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`}
          fill="none"
          stroke={color}
          strokeWidth="14"
          strokeLinecap="round"
          style={{ strokeDasharray: dash }}
        />
        {ticks.map(({ v, x1, y1 }) => (
          <circle key={v} cx={x1} cy={y1} r="1.6" fill="var(--muted)" />
        ))}
        <motion.g style={{ rotate, originX: '100px', originY: '100px', transformBox: 'view-box' }}>
          <path d="M100 30 L104.5 100 L95.5 100 Z" fill="var(--ink)" />
        </motion.g>
        <circle cx="100" cy="100" r="9" fill="var(--panel)" stroke="var(--ink)" strokeWidth="3" />
      </svg>
      <div className="-mt-1 text-center">
        <span className="text-5xl font-extrabold tabular-nums tracking-tight" style={{ color }}>
          {localDigits(shown, lang)}
        </span>
        <span className="ml-0.5 text-2xl font-bold text-muted">%</span>
      </div>
    </div>
  )
}
