import { useApp } from '../context/AppContext'

// Splits the message into plain text and <mark> pieces using the spans the
// API returned. Each mark is a button so it works with touch and keyboard.
export default function HighlightedMessage({ message, highlights, reasons, active, onPick }) {
  const { lang } = useApp()
  const titles = Object.fromEntries(reasons.map((r) => [r.id, r.title[lang]]))
  titles.personal_number = lang === 'bn' ? 'ব্যক্তিগত মোবাইল নম্বর' : 'Personal mobile number'

  const pieces = []
  let cursor = 0
  for (const span of [...highlights].sort((a, b) => a.start - b.start)) {
    if (span.start < cursor) continue
    if (span.start > cursor) pieces.push({ text: message.slice(cursor, span.start) })
    pieces.push({ text: message.slice(span.start, span.end), span })
    cursor = span.end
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
