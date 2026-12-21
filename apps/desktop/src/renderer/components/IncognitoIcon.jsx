// Crisp geometric Incognito / Private browsing mark.
export default function IncognitoIcon({ className = 'h-4 w-4', strokeWidth = 1.6 }) {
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
      <path d="M4 11.5h16" />
      <path d="M7.5 11.5 9.2 5.9a1.4 1.4 0 0 1 1.75-.95L12 5.3l1.05-.35a1.4 1.4 0 0 1 1.75.95l1.7 5.6" />
      <circle cx="8.5" cy="16.25" r="2.75" />
      <circle cx="15.5" cy="16.25" r="2.75" />
      <path d="M11.25 16.25h1.5" />
    </svg>
  )
}
