import { useState } from 'react'
import { NEW_TAB_URL, HISTORY_URL, SETTINGS_URL } from '../lib/url.js'
import BackspaceLogo from './BackspaceLogo.jsx'
import IncognitoIcon from './IncognitoIcon.jsx'

function TabIcon({ tab, isActive, showFavicon, onFaviconError }) {
  if (tab.isLoading) {
    return (
      <span
        aria-label="Loading"
        className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-[1.75px] border-line-strong border-t-accent"
      />
    )
  }

  if (tab.incognito && !showFavicon) {
    return (
      <IncognitoIcon
        className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-ink' : 'text-ink-muted'}`}
        strokeWidth={1.7}
      />
    )
  }

  if (showFavicon) {
    return (
      <img
        src={tab.favicon}
        alt=""
        onError={onFaviconError}
        className="h-3.5 w-3.5 shrink-0 rounded-[3px] object-contain"
      />
    )
  }

  const toneClass = isActive ? 'text-accent' : 'text-ink-muted'

  if (tab.url === NEW_TAB_URL) {
    return <BackspaceLogo className={`h-3.5 w-3.5 shrink-0 ${toneClass}`} strokeWidth={1.8} />
  }

  if (tab.url === HISTORY_URL) {
    return (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={`h-3.5 w-3.5 shrink-0 ${toneClass}`}>
        <circle cx="10" cy="10" r="6.75" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M10 6.5v3.75l2.5 1.5" />
      </svg>
    )
  }

  if (tab.url === SETTINGS_URL) {
    return (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={`h-3.5 w-3.5 shrink-0 ${toneClass}`}>
        <circle cx="10" cy="10" r="2.75" />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M10 3.25v1.5m0 10.5v1.5m6.75-6.75h-1.5m-10.5 0h-1.5m11.52-4.77-1.06 1.06M6.29 13.71l-1.06 1.06m9.54 0-1.06-1.06M6.29 6.29 5.23 5.23"
        />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.55" className={`h-3.5 w-3.5 shrink-0 ${toneClass}`}>
      <circle cx="10" cy="10" r="6.75" />
      <path d="M3.5 10h13M10 3.25c1.9 1.9 2.9 4.2 2.9 6.75s-1 4.85-2.9 6.75c-1.9-1.9-2.9-4.2-2.9-6.75s1-4.85 2.9-6.75Z" />
    </svg>
  )
}

export default function Tab({ tab, isActive, showDivider, onHoverChange, onSelect, onClose }) {
  const [failedFavicon, setFailedFavicon] = useState(null)
  const displayTitle = tab.title || tab.url || (tab.incognito ? 'Private Tab' : 'New Tab')
  const showFavicon = tab.favicon && failedFavicon !== tab.favicon

  return (
    <div
      role="tab"
      aria-selected={isActive}
      tabIndex={0}
      onClick={onSelect}
      onMouseEnter={() => onHoverChange?.(true)}
      onMouseLeave={() => onHoverChange?.(false)}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onSelect()
        }
      }}
      title={tab.incognito ? `${displayTitle} (Private)` : displayTitle}
      style={isActive ? { boxShadow: 'var(--shadow-tab)' } : undefined}
      className={[
        'app-no-drag group relative flex h-[30px] min-w-28 max-w-52 flex-1 cursor-default items-center gap-2 rounded-[10px] px-2.5 transition-all duration-150',
        isActive
          ? 'bg-elevated text-ink'
          : tab.incognito
            ? 'bg-hover/60 text-ink-secondary hover:bg-hover hover:text-ink'
            : 'bg-transparent text-ink-secondary hover:bg-hover hover:text-ink'
      ].join(' ')}
    >
      <TabIcon
        tab={tab}
        isActive={isActive}
        showFavicon={showFavicon}
        onFaviconError={() => setFailedFavicon(tab.favicon)}
      />

      <span className="min-w-0 flex-1 truncate text-[12px] font-medium">
        {displayTitle}
      </span>

      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation()
          onClose()
        }}
        aria-label={`Close ${displayTitle}`}
        title="Close tab (Ctrl+W)"
        className={[
          'flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded text-ink-muted transition-opacity hover:bg-hover hover:text-ink',
          isActive ? 'opacity-65 hover:opacity-100' : 'opacity-0 group-hover:opacity-100'
        ].join(' ')}
      >
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-2.5 w-2.5">
          <path strokeLinecap="round" d="M4.5 4.5l7 7m0-7-7 7" />
        </svg>
      </button>

      {showDivider ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-px top-1/2 h-3.5 w-px -translate-y-1/2 bg-line-strong opacity-50"
        />
      ) : null}
    </div>
  )
}
