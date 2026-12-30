export default function Logo({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 4 8 13v17c0 15.5 10.2 26.6 24 30 13.8-3.4 24-14.5 24-30V13L32 4Z" fill="#E24B4A" />
      <path d="M20 22h24a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H30l-7 6v-6h-3a3 3 0 0 1-3-3V25a3 3 0 0 1 3-3Z" fill="#fff" />
      <path d="M32 26v7" stroke="#E24B4A" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="32" cy="37.5" r="2" fill="#E24B4A" />
    </svg>
  )
}
