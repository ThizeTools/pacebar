/** Pacebar logo: session and weekly bars with the pace marker. */
export function PacebarIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      className={className}
    >
      <rect x="2.5" y="4.5" width="19" height="5.5" rx="2.75" />
      <rect x="2.5" y="14" width="19" height="5.5" rx="2.75" />
      <path d="M5.5 7.25h7" />
      <path d="M5.5 16.75h4" />
      <path d="M15.5 2.5v19" />
    </svg>
  )
}
