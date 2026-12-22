import { useEffect, useRef, useState } from 'react'
import { useBrowserStore, selectActiveTab } from '../store/useBrowserStore.js'
import { useOverlayOpen } from '../hooks/useOverlayOpen.js'
import { BRAND } from '../lib/brand.js'
import { version } from '../../../package.json'
import BackspaceLogo from './BackspaceLogo.jsx'

const menuItemClass =
  'flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[12.5px] text-ink transition-colors hover:bg-hover'

const shortcutClass = 'ml-6 text-[11px] text-ink-muted tabular-nums'

export default function MainMenu() {
  const [isOpen, setIsOpen] = useState(false)
  const [showAbout, setShowAbout] = useState(false)
  const containerRef = useRef(null)

  const activeTab = useBrowserStore(selectActiveTab)
  const showBookmarksBar = useBrowserStore((state) => state.showBookmarksBar)
  const toggleBookmarksBar = useBrowserStore((state) => state.toggleBookmarksBar)
  const updateState = useBrowserStore((state) => state.updateState)

  const canZoom = activeTab?.hasView ?? false
  const zoomPercent = activeTab?.zoomPercent ?? 100

  useOverlayOpen(isOpen)

  const closeMenu = () => {
    setIsOpen(false)
    setShowAbout(false)
  }

  useEffect(() => {
    if (!isOpen) return undefined

    const handleMouseDown = (event) => {
      if (!containerRef.current?.contains(event.target)) {
        closeMenu()
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeMenu()
      }
    }

    document.addEventListener('mousedown', handleMouseDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const triggerAction = (action, { keepOpen = false } = {}) => {
    window.api.runAction(action)
    if (!keepOpen) {
      closeMenu()
    }
  }

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => {
          if (isOpen) {
            closeMenu()
          } else {
            setShowAbout(false)
            setIsOpen(true)
          }
        }}
        aria-label="Menu"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        title="Menu"
        className={[
          'relative flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-hover hover:text-ink active:bg-press',
          isOpen ? 'bg-hover text-ink' : ''
        ].join(' ')}
      >
        <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5">
          <circle cx="10" cy="4.75" r="1.3" />
          <circle cx="10" cy="10" r="1.3" />
          <circle cx="10" cy="15.25" r="1.3" />
        </svg>
        {updateState.status === 'ready' ? (
          <span
            aria-hidden="true"
            className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-accent"
          />
        ) : null}
      </button>

      {isOpen ? (
        <div
          role="menu"
          aria-label="Main menu"
          className={[
            'glass-pop animate-pop-in absolute right-0 top-full z-50 mt-2 rounded-2xl p-1.5',
            showAbout ? 'w-[300px]' : 'w-64'
          ].join(' ')}
        >
          {showAbout ? (
            <div className="p-1.5">
              <div className="mb-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowAbout(false)}
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-ink-muted transition-colors hover:bg-hover hover:text-ink"
                >
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-3 w-3">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10 3.5 5.5 8l4.5 4.5" />
                  </svg>
                  Back
                </button>
                <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium tabular-nums text-accent">
                  v{version}
                </span>
              </div>

              <div className="ambient-canvas rounded-xl border border-line p-4 text-center">
                <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-accent text-accent-contrast shadow-sm">
                  <BackspaceLogo className="h-5 w-5" strokeWidth={1.85} />
                </div>
                <div className="font-display text-[16px] font-semibold tracking-tight text-ink">
                  {BRAND.fullName}
                </div>
                <p className="mt-1 text-[12px] leading-relaxed text-ink-secondary">
                  {BRAND.tagline}
                </p>
              </div>

              <div className="mt-3 flex items-center justify-between rounded-xl border border-line bg-surface/60 px-3 py-2.5">
                <div className="min-w-0">
                  <div className="text-[10.5px] text-ink-muted">Built by</div>
                  <div className="truncate text-[13px] font-semibold text-ink">
                    {BRAND.author}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    window.api.createTab(BRAND.githubUrl)
                    closeMenu()
                  }}
                  title={`Open ${BRAND.githubUrl}`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-elevated px-2.5 py-1.5 text-[11.5px] font-medium text-ink transition-colors hover:border-line-strong hover:bg-hover"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5">
                    <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                  </svg>
                  <span>GitHub</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              <button type="button" role="menuitem" onClick={() => triggerAction('new-tab')} className={menuItemClass}>
                <span>New tab</span>
                <span className={shortcutClass}>Ctrl+T</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => triggerAction('new-incognito-tab')}
                className={menuItemClass}
              >
                <span>New private tab</span>
                <span className={shortcutClass}>Ctrl+Shift+N</span>
              </button>

              <div className="my-1 border-t border-line" />

              <button type="button" role="menuitem" onClick={() => triggerAction('open-history')} className={menuItemClass}>
                <span>History</span>
                <span className={shortcutClass}>Ctrl+H</span>
              </button>

              <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={showBookmarksBar}
                onClick={() => {
                  toggleBookmarksBar()
                  closeMenu()
                }}
                className={menuItemClass}
              >
                <span>Bookmarks bar</span>
                {showBookmarksBar ? (
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.1" className="h-3.5 w-3.5 text-accent">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m3.5 8.5 3 3 6-6.5" />
                  </svg>
                ) : (
                  <span className="h-3.5 w-3.5" />
                )}
              </button>

              <button type="button" role="menuitem" onClick={() => triggerAction('toggle-downloads')} className={menuItemClass}>
                <span>Downloads</span>
                <span className={shortcutClass}>Ctrl+J</span>
              </button>

              <button type="button" role="menuitem" onClick={() => triggerAction('open-settings')} className={menuItemClass}>
                <span>Settings</span>
                <span className={shortcutClass}>Ctrl+,</span>
              </button>

              <div className="my-1 border-t border-line" />

              <div className="flex items-center justify-between px-2.5 py-1.5 text-[12.5px] text-ink">
                <span>Zoom</span>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    disabled={!canZoom}
                    onClick={() => triggerAction('zoom-out', { keepOpen: true })}
                    aria-label="Zoom out"
                    title="Zoom out (Ctrl+-)"
                    className="flex h-6 w-6 items-center justify-center rounded text-xs text-ink-secondary hover:bg-hover hover:text-ink disabled:cursor-default disabled:opacity-30"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    disabled={!canZoom}
                    onClick={() => triggerAction('zoom-reset', { keepOpen: true })}
                    aria-label="Reset zoom"
                    title="Reset zoom (Ctrl+0)"
                    className="h-6 min-w-11 rounded px-1 text-[11.5px] font-medium tabular-nums text-ink hover:bg-hover disabled:cursor-default disabled:opacity-30"
                  >
                    {zoomPercent}%
                  </button>
                  <button
                    type="button"
                    disabled={!canZoom}
                    onClick={() => triggerAction('zoom-in', { keepOpen: true })}
                    aria-label="Zoom in"
                    title="Zoom in (Ctrl++)"
                    className="flex h-6 w-6 items-center justify-center rounded text-xs text-ink-secondary hover:bg-hover hover:text-ink disabled:cursor-default disabled:opacity-30"
                  >
                    +
                  </button>
                </div>
              </div>

              <button type="button" role="menuitem" onClick={() => triggerAction('toggle-fullscreen')} className={menuItemClass}>
                <span>Full screen</span>
                <span className={shortcutClass}>F11</span>
              </button>

              <div className="my-1 border-t border-line" />

              {updateState.status === 'ready' ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    window.api.updateInstall()
                    closeMenu()
                  }}
                  className="flex w-full items-center justify-between rounded-md bg-accent-soft px-2.5 py-1.5 text-left text-[12.5px] font-medium text-accent transition-opacity hover:opacity-90"
                >
                  <span>Update ready, restart to install</span>
                </button>
              ) : (
                <button
                  type="button"
                  role="menuitem"
                  disabled={updateState.status === 'checking' || updateState.status === 'downloading'}
                  onClick={() => {
                    window.api.updateCheck()
                    closeMenu()
                  }}
                  className={`${menuItemClass} disabled:cursor-default disabled:opacity-60`}
                >
                  <span>
                    {updateState.status === 'checking'
                      ? 'Checking for updates…'
                      : updateState.status === 'downloading'
                        ? `Downloading update (${updateState.percent}%)`
                        : 'Check for updates'}
                  </span>
                </button>
              )}

              <button type="button" role="menuitem" onClick={() => setShowAbout(true)} className={menuItemClass}>
                <span>About {BRAND.name}</span>
              </button>
            </>
          )}
        </div>
      ) : null}
    </div>
  )
}
