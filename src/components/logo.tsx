export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className} fill="none">
      <rect width="32" height="32" rx="8" fill="var(--primary)" />
      <path
        d="M9 12.5h12.5m0 0-3.5-3.5m3.5 3.5-3.5 3.5M23 19.5H10.5m0 0 3.5-3.5m-3.5 3.5 3.5 3.5"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
