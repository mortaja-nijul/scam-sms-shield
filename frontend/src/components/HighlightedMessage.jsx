import { useApp } from '../context/AppContext'

// The API counts characters the way Python does (one per code point), but a
// JavaScript string counts an emoji as two. This turns API positions into
// positions in the JavaScript string.
export function codePointIndex(text) {
  const units = [0]
  let total = 0
  for (const ch of text) {
    total += ch.length
    units.push(total)
  }
  return (cp) => units[Math.min(Math.max(cp, 0), units.length - 1)]
}

// Splits the message into plain text and <mark> pieces using the spans the
// API returned. Each mark is a button so it works with touch and keyboard.
export default function HighlightedMessage({ message, highlights, reasons, active, onPick }) {
  const { lang } = useApp()
  const titles = Object.fromEntries(reasons.map((r) => [r.id, r.title[lang]]))
  titles.personal_number = lang === 'bn' ? 'ব্যক্তিগত মোবাইল নম্বর' : 'Personal mobile number'

  const at = codePointIndex(message)
  const pieces = []
  let cursor = 0
  for (const span of [...highlights].sort((a, b) => a.start - b.start)) {
    const start = at(span.start)
    const end = at(span.end)
    if (start < cursor) continue
    if (start > cursor) pieces.push({ text: message.slice(cursor, start) })
    pieces.push({ text: message.slice(start, end), span })
    cursor = end
  }
  if (cursor < message.length) pieces.push({ text: message.slice(cursor) })

  return (
    <p className="whitespace-pre-wrap break-words rounded-xl border border-line bg-panel-2 p-4 text-[16px] leading-8">
      {pieces.map((piece, i) =>
        piece.span ? (
          <mark
            key={i}
            role="button"
            tabIndex={0}
            title={titles[piece.span.reason_id] || ''}
            onClick={() => onPick(piece.span.reason_id)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onPick(piece.span.reason_id)}
            className={`hl hl-${piece.span.severity} cursor-pointer ${
              active === piece.span.reason_id ? 'outline-2 outline-offset-1 outline-accent' : ''
            }`}
          >
            {piece.text}
          </mark>
        ) : (
          <span key={i}>{piece.text}</span>
        ),
      )}
    </p>
  )
}
