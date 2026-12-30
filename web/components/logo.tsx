export function Logo({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path
        d="M16 2.5 4.5 7v8.2c0 7 4.8 12.6 11.5 14.3 6.7-1.7 11.5-7.3 11.5-14.3V7L16 2.5Z"
        fill="var(--brand)"
      />
      <rect x="10" y="10.5" width="12" height="9" rx="2" fill="var(--background)" />
      <path d="m12.5 19.5-1.5 3 4-3" fill="var(--background)" />
      <path d="M13 15.2h6M13 13h4" stroke="var(--brand)" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
