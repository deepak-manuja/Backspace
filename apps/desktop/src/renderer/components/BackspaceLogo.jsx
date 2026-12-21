// Signature Backspace keycap emblem (scales cleanly from 14px tab icon to hero mark).
export default function BackspaceLogo({ className = 'h-4 w-4', strokeWidth = 1.75 }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M8.75 6.25h9.5a2.25 2.25 0 0 1 2.25 2.25v7a2.25 2.25 0 0 1-2.25 2.25h-9.5a2.25 2.25 0 0 1-1.74-.82L3 12l4.01-4.93a2.25 2.25 0 0 1 1.74-.82Z" />
      <path d="m11.75 9.75 4.5 4.5m0-4.5-4.5 4.5" />
    </svg>
  )
}
