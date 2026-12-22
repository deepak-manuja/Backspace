import { useEffect, useMemo, useRef, useState } from 'react'
import { useBrowserStore, selectActiveTab } from '../store/useBrowserStore.js'
import { useOverlayOpen } from '../hooks/useOverlayOpen.js'
import { SEARCH_ENGINES, isInternalUrl, resolveAddressInput } from '../lib/url.js'
import BackspaceLogo from './BackspaceLogo.jsx'

const MAX_SUGGESTIONS = 7

function buildSuggestions(query, bookmarks, historyItems) {
  const needle = query.trim().toLowerCase()
  const seen = new Set()
  const results = []

  const bookmarkMatches = bookmarks.filter((item) => {
    if (!needle) return true
    return (
      item.title.toLowerCase().includes(needle) ||
      item.url.toLowerCase().includes(needle)
    )
  })

  for (const item of bookmarkMatches) {
    if (seen.has(item.url)) continue
    seen.add(item.url)
    results.push({
      id: `bm-${item.id}`,
      type: 'bookmark',
      title: item.title || item.url,
      url: item.url
    })
    if (results.length >= MAX_SUGGESTIONS) return results
  }

  for (const item of historyItems) {
    if (seen.has(item.url)) continue
    seen.add(item.url)
    results.push({
      id: `hi-${item.id}`,
      type: 'history',
      title: item.title || item.url,
      url: item.url
    })
    if (results.length >= MAX_SUGGESTIONS) return results
  }

  return results
}

function AddressBadge({ url, isFocused }) {
  if (isFocused) {
    return (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" className="h-3.5 w-3.5 shrink-0 text-ink-muted">
        <circle cx="9.25" cy="9.25" r="5.5" />
        <path strokeLinecap="round" d="m13.5 13.5 3 3" />
      </svg>
    )
  }

  if (isInternalUrl(url)) {
    return <BackspaceLogo className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={1.85} />
  }

  if (url.startsWith('https://')) {
    return (
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-3 w-3 shrink-0 text-ink-muted">
        <rect x="3.5" y="7" width="9" height="6.25" rx="1.5" />
        <path strokeLinecap="round" d="M5.5 7V5.25a2.5 2.5 0 0 1 5 0V7" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" className="h-3.5 w-3.5 shrink-0 text-ink-muted">
      <circle cx="10" cy="10" r="6.75" />
      <path d="M3.5 10h13M10 3.25c1.9 1.9 2.9 4.2 2.9 6.75s-1 4.85-2.9 6.75c-1.9-1.9-2.9-4.2-2.9-6.75s1-4.85 2.9-6.75Z" />
    </svg>
  )
}

export default function AddressBar() {
  const activeTabId = useBrowserStore((state) => state.activeTabId)
  const url = useBrowserStore((state) => selectActiveTab(state)?.url ?? '')
  const searchEngine = useBrowserStore((state) => state.settings.searchEngine)
  const bookmarks = useBrowserStore((state) => state.bookmarks)

  const [inputValue, setInputValue] = useState(url)
  const [isFocused, setIsFocused] = useState(false)
  const [isEdited, setIsEdited] = useState(false)
  const [historyMatches, setHistoryMatches] = useState([])
  const [activeIndex, setActiveIndex] = useState(-1)
  const [dismissed, setDismissed] = useState(false)

  const inputRef = useRef(null)
  const skipBlurResetRef = useRef(false)
  const lastSyncedUrlRef = useRef(url)
  const prevActiveTabIdRef = useRef(activeTabId)
  const requestIdRef = useRef(0)

  const engineLabel = (SEARCH_ENGINES[searchEngine] ?? SEARCH_ENGINES.duckduckgo).label

  const suggestions = useMemo(
    () => (isFocused && isEdited && !dismissed ? buildSuggestions(inputValue, bookmarks, historyMatches) : []),
    [isFocused, isEdited, dismissed, inputValue, bookmarks, historyMatches]
  )
  const showSuggestions = suggestions.length > 0

  useOverlayOpen(showSuggestions)

  useEffect(() => {
    if (!isFocused || !isEdited || dismissed) {
      setHistoryMatches([])
      return undefined
    }

    const query = inputValue.trim()
    const requestId = ++requestIdRef.current
    const timeoutId = setTimeout(() => {
      window.api
        .historySearch(query, 8)
        .then((rows) => {
          if (requestIdRef.current === requestId && Array.isArray(rows)) {
            setHistoryMatches(rows)
          }
        })
        .catch(() => {})
    }, 80)

    return () => clearTimeout(timeoutId)
  }, [isFocused, isEdited, dismissed, inputValue])

  useEffect(() => {
    setActiveIndex(-1)
  }, [inputValue, isFocused, dismissed])

  // Focus and select the address bar when Ctrl+L / Cmd+L arrives from main.
  useEffect(() => {
    return window.api.onFocusAddressBar(() => {
      setDismissed(false)
      inputRef.current?.focus()
      inputRef.current?.select()
    })
  }, [])

  // Always snap to the newly active tab's URL on tab switch, and mirror
  // navigation updates on the same tab whenever the user isn't editing.
  useEffect(() => {
    if (prevActiveTabIdRef.current !== activeTabId) {
      prevActiveTabIdRef.current = activeTabId
      lastSyncedUrlRef.current = url
      skipBlurResetRef.current = false
      setInputValue(url)
      setIsEdited(false)
      setDismissed(false)
      if (isFocused) {
        inputRef.current?.blur()
      }
      return
    }

    if (!isFocused && url !== lastSyncedUrlRef.current) {
      lastSyncedUrlRef.current = url
      setInputValue(url)
      setIsEdited(false)
    }
  }, [activeTabId, url, isFocused])

  const navigateTo = (targetUrl) => {
    setInputValue(targetUrl)
    setIsEdited(false)
    setDismissed(false)
    skipBlurResetRef.current = true
    inputRef.current?.blur()
    window.api.navigate(targetUrl)
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (activeIndex >= 0 && suggestions[activeIndex]) {
      navigateTo(suggestions[activeIndex].url)
      return
    }

    const target = resolveAddressInput(inputValue, searchEngine)
    if (!target) {
      lastSyncedUrlRef.current = url
      setInputValue(url)
      setIsEdited(false)
      inputRef.current?.blur()
      return
    }

    navigateTo(target)
  }

  const handleFocus = (event) => {
    setIsFocused(true)
    setDismissed(false)
    event.target.select()
  }

  const handleBlur = () => {
    setIsFocused(false)
    setIsEdited(false)
    setDismissed(false)
    if (skipBlurResetRef.current) {
      skipBlurResetRef.current = false
      return
    }
    lastSyncedUrlRef.current = url
    setInputValue(url)
  }

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowDown' && showSuggestions) {
      event.preventDefault()
      setActiveIndex((idx) => (idx + 1) % suggestions.length)
      return
    }
    if (event.key === 'ArrowUp' && showSuggestions) {
      event.preventDefault()
      setActiveIndex((idx) => (idx <= 0 ? suggestions.length - 1 : idx - 1))
      return
    }
    if (event.key === 'Escape') {
      if (showSuggestions) {
        event.preventDefault()
        setDismissed(true)
        return
      }
      lastSyncedUrlRef.current = url
      setInputValue(url)
      setIsEdited(false)
      inputRef.current?.blur()
    }
  }

  return (
    <form onSubmit={handleSubmit} className="relative min-w-0 flex-1">
      <div className="flex h-[32px] w-full items-center gap-2 rounded-[10px] border border-transparent bg-field px-3 transition-[border-color,box-shadow] hover:border-line-strong focus-within:border-accent focus-within:bg-elevated focus-within:shadow-[0_0_0_3px_var(--accent-ring)]">
        <AddressBadge url={url} isFocused={isFocused} />
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(event) => {
            setInputValue(event.target.value)
            setIsEdited(true)
            setDismissed(false)
          }}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          placeholder={`Search ${engineLabel} or enter address`}
          aria-label="Address bar"
          aria-autocomplete="list"
          aria-expanded={showSuggestions}
          spellCheck={false}
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-muted"
        />
      </div>

      {showSuggestions ? (
        <ul
          role="listbox"
          aria-label="Address suggestions"
          className="glass-pop animate-pop-in absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl p-1.5"
        >
          {suggestions.map((item, index) => {
            const isHighlighted = index === activeIndex
            return (
              <li key={item.id} role="option" aria-selected={isHighlighted}>
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => navigateTo(item.url)}
                  className={[
                    'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors',
                    isHighlighted ? 'bg-hover text-ink' : 'text-ink hover:bg-hover'
                  ].join(' ')}
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center text-ink-muted">
                    {item.type === 'bookmark' ? (
                      <svg viewBox="0 0 20 20" fill="currentColor" className="h-3 w-3 text-accent">
                        <path d="m10 2.75 2.24 4.54 5.01.73-3.62 3.53.85 4.99L10 14.18l-4.48 2.36.85-4.99-3.62-3.53 5.01-.73L10 2.75Z" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-3.5 w-3.5">
                        <circle cx="10" cy="10" r="6.75" />
                        <path strokeLinecap="round" d="M10 6.5v3.75l2.5 1.5" />
                      </svg>
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px] font-medium text-ink">{item.title}</div>
                    <div className="truncate text-[11px] text-ink-muted">{item.url}</div>
                  </div>
                  {isHighlighted ? (
                    <span className="shrink-0 rounded border border-line bg-surface px-1.5 py-0.5 text-[10px] text-ink-muted">
                      ↵
                    </span>
                  ) : null}
                </button>
              </li>
            )
          })}
        </ul>
      ) : null}
    </form>
  )
}
