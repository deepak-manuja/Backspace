import { useState } from 'react'

function getHostname(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase()
  } catch {
    return ''
  }
}

// Crisp authentic inline brand marks for common sites (instant, vector-sharp, works offline).
function getKnownBrandIcon(hostname) {
  if (hostname === 'github.com' || hostname.endsWith('.github.com')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 text-ink">
        <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
      </svg>
    )
  }

  if (hostname === 'youtube.com' || hostname.endsWith('.youtube.com') || hostname === 'youtu.be') {
    return (
      <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]">
        <rect x="2" y="5" width="20" height="14" rx="4.2" fill="#FF0033" />
        <path d="M10.1 9.15 15.6 12l-5.5 2.85V9.15Z" fill="#FFFFFF" />
      </svg>
    )
  }

  if (hostname === 'reddit.com' || hostname.endsWith('.reddit.com')) {
    return (
      <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]">
        <circle cx="12" cy="12" r="10" fill="#FF4500" />
        <path
          d="M16.67 12a1.46 1.46 0 0 0-2.47-1 7.12 7.12 0 0 0-3.85-1.23l.65-3.08 2.13.45a1 1 0 1 0 .14-.62l-2.38-.5a.32.32 0 0 0-.38.24l-.73 3.44a7.14 7.14 0 0 0-3.89 1.23 1.46 1.46 0 1 0-1.61 2.39 2.87 2.87 0 0 0 0 .44c0 2.24 2.61 4.06 5.83 4.06s5.83-1.82 5.83-4.06a2.87 2.87 0 0 0 0-.44 1.46 1.46 0 0 0 .43-1.32ZM9.27 13a1 1 0 1 1 1 1 1 1 0 0 1-1-1Zm5.58 2.75a3.84 3.84 0 0 1-2.85.88 3.84 3.84 0 0 1-2.85-.88.28.28 0 0 1 .4-.4 3.31 3.31 0 0 0 2.45.7 3.31 3.31 0 0 0 2.45-.7.28.28 0 0 1 .4.4Zm-.12-1.75a1 1 0 1 1 1-1 1 1 0 0 1-1 1Z"
          fill="#FFFFFF"
        />
      </svg>
    )
  }

  if (hostname === 'news.ycombinator.com') {
    return (
      <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]">
        <rect x="2.5" y="2.5" width="19" height="19" rx="4.5" fill="#FF6600" />
        <path
          d="M7.6 6.75h2l2.4 4.95 2.4-4.95h2l-3.45 6.8v3.7h-1.9v-3.7L7.6 6.75Z"
          fill="#FFFFFF"
        />
      </svg>
    )
  }

  if (hostname === 'wikipedia.org' || hostname.endsWith('.wikipedia.org')) {
    return (
      <svg viewBox="0 0 24 24" className="h-[21px] w-[21px] text-ink" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3.5 6.5h3.2M10.4 6.5h3.2M17.3 6.5h3.2M5.2 6.5 9.1 17.5 12 10.1l2.9 7.4 3.9-11" />
      </svg>
    )
  }

  if (hostname === 'duckduckgo.com' || hostname.endsWith('.duckduckgo.com')) {
    return (
      <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]">
        <circle cx="12" cy="12" r="10" fill="#DE5833" />
        <path d="M9.6 6.8c2.6-.3 4.9 1.2 4.8 3.9-.1 1.6-.6 2.8-.6 4.7 0 1.4.2 2.4.7 3.4-1.3.4-2.8.5-4.3.2-.2-1.8-.8-3.2-.9-5.1-.1-2.2-1.1-3.3-1.1-4.8 0-1.1.5-2.1 1.4-2.3Z" fill="#FFFFFF" />
        <circle cx="10.9" cy="10.1" r="0.85" fill="#1E293B" />
        <circle cx="13.2" cy="10.2" r="0.7" fill="#1E293B" />
        <path d="M10.4 12.1c1.3-.3 3.7-.4 4.8.1.9.4.8 1.2-.2 1.4-1.4.3-3.1.2-4.6-.2-.6-.2-.6-1.1 0-1.3Z" fill="#FBBF24" />
        <path d="M10.7 16.5l1.3-.8 1.3.8-1.3.8-1.3-.8Z" fill="#34D399" />
      </svg>
    )
  }

  if (hostname === 'x.com' || hostname === 'twitter.com') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-[18px] w-[18px] text-ink">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
      </svg>
    )
  }

  if (hostname === 'google.com' || hostname.endsWith('.google.com')) {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5">
        <path d="M21.8 12.23c0-.7-.06-1.38-.18-2.03H12v3.84h5.5a4.7 4.7 0 0 1-2.04 3.08v2.56h3.3c1.93-1.78 3.04-4.4 3.04-7.45Z" fill="#4285F4" />
        <path d="M12 22c2.76 0 5.07-.91 6.76-2.48l-3.3-2.56c-.91.61-2.08.97-3.46.97-2.66 0-4.91-1.8-5.72-4.21H2.87v2.64A10 10 0 0 0 12 22Z" fill="#34A853" />
        <path d="M6.28 13.72a6 6 0 0 1 0-3.44V7.64H2.87a10 10 0 0 0 0 8.72l3.41-2.64Z" fill="#FBBC05" />
        <path d="M12 6.07c1.5 0 2.85.52 3.91 1.53l2.93-2.93A9.99 9.99 0 0 0 2.87 7.64l3.41 2.64C7.09 7.87 9.34 6.07 12 6.07Z" fill="#EA4335" />
      </svg>
    )
  }

  if (hostname === 'spotify.com' || hostname === 'open.spotify.com') {
    return (
      <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]">
        <circle cx="12" cy="12" r="10" fill="#1DB954" />
        <path d="M7.6 9.9c3-.9 6.5-.7 9.2.8M8.2 12.9c2.5-.7 5.3-.5 7.5.7M8.8 15.7c2-.5 4.2-.4 6 .6" fill="none" stroke="#111110" strokeWidth="1.65" strokeLinecap="round" />
      </svg>
    )
  }

  if (hostname === 'figma.com' || hostname.endsWith('.figma.com')) {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5">
        <path d="M9 12a3 3 0 1 1 0-6h3v6H9Z" fill="#F24E1E" />
        <path d="M12 6h3a3 3 0 1 1 0 6h-3V6Z" fill="#FF7262" />
        <path d="M12 12h3a3 3 0 1 1-3 3v-3Z" fill="#1ABCFE" />
        <path d="M6 15a3 3 0 0 1 3-3h3v3a3 3 0 0 1-6 0Z" fill="#A259FF" />
        <path d="M6 21a3 3 0 0 1 3-3h3v3a3 3 0 1 1-6 0Z" fill="#0ACF83" />
      </svg>
    )
  }

  if (hostname === 'discord.com') {
    return (
      <svg viewBox="0 0 24 24" fill="#5865F2" className="h-5 w-5">
        <path d="M20.32 4.37a19.8 19.8 0 0 0-4.89-1.52.07.07 0 0 0-.08.04c-.21.37-.45.86-.62 1.24a18.27 18.27 0 0 0-5.49 0 12.64 12.64 0 0 0-.62-1.24.08.08 0 0 0-.08-.04A19.74 19.74 0 0 0 3.65 4.37a.07.07 0 0 0-.03.03C.53 9.05-.32 13.58.1 18.06a.08.08 0 0 0 .03.06 19.9 19.9 0 0 0 6 3.03.08.08 0 0 0 .08-.03c.46-.63.87-1.3 1.23-1.99a.08.08 0 0 0-.04-.11 13.1 13.1 0 0 1-1.87-.89.08.08 0 0 1-.01-.13c.13-.09.25-.19.37-.29a.07.07 0 0 1 .08-.01c3.93 1.79 8.18 1.79 12.06 0a.07.07 0 0 1 .08.01c.12.1.25.2.37.29a.08.08 0 0 1-.01.13c-.6.35-1.22.65-1.87.89a.08.08 0 0 0-.04.11c.36.7.77 1.36 1.23 1.99a.08.08 0 0 0 .08.03 19.84 19.84 0 0 0 6-3.03.08.08 0 0 0 .03-.06c.5-5.18-.84-9.68-3.55-13.66a.06.06 0 0 0-.03-.03ZM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.96 2.42-2.16 2.42Zm7.97 0c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Z" />
      </svg>
    )
  }

  return null
}

// Renders crisp real brand icons for popular sites, falling back to the site's live favicon
// and finally a minimal globe icon — never generic pastel letter squares.
export default function QuickLinkIcon({ url, title }) {
  const hostname = getHostname(url)
  const [stage, setStage] = useState(0) // 0: google s2 favicon, 1: origin favicon.ico, 2: globe

  const known = getKnownBrandIcon(hostname)
  if (known) return known

  if (hostname && stage < 2) {
    const src =
      stage === 0
        ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=64`
        : `https://${hostname}/favicon.ico`

    return (
      <img
        src={src}
        alt={title || hostname}
        onError={() => setStage((s) => s + 1)}
        className="h-5 w-5 rounded-[4px] object-contain"
        loading="lazy"
      />
    )
  }

  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      className="h-5 w-5 text-ink-secondary"
    >
      <circle cx="10" cy="10" r="6.75" />
      <path d="M3.5 10h13M10 3.25c1.9 1.9 2.9 4.2 2.9 6.75s-1 4.85-2.9 6.75c-1.9-1.9-2.9-4.2-2.9-6.75s1-4.85 2.9-6.75Z" />
    </svg>
  )
}
