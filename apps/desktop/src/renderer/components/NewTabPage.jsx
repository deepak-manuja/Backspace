import { useEffect, useState } from 'react'
import { useBrowserStore, selectActiveTab } from '../store/useBrowserStore.js'
import { SEARCH_ENGINES, isHttpUrl, resolveAddressInput } from '../lib/url.js'
import { BRAND } from '../lib/brand.js'
import BackspaceLogo from './BackspaceLogo.jsx'
import IncognitoIcon from './IncognitoIcon.jsx'
import QuickLinkIcon from './QuickLinkIcon.jsx'

function getGreeting(hour, name) {
  const base =
    hour < 5
      ? 'Quiet night'
      : hour < 12
        ? 'Good morning'
        : hour < 17
          ? 'Good afternoon'
          : hour < 22
            ? 'Good evening'
            : 'Good night'
  return name ? `${base}, ${name}` : base
}

function getDomain(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

export default function NewTabPage() {
  const activeTab = useBrowserStore(selectActiveTab)
  const isIncognito = Boolean(activeTab?.incognito)
  const newTab = useBrowserStore((state) => state.newTab)
  const bookmarks = useBrowserStore((state) => state.bookmarks)
  const searchEngine = useBrowserStore((state) => state.settings.searchEngine)
  const engineLabel = (SEARCH_ENGINES[searchEngine] ?? SEARCH_ENGINES.duckduckgo).label

  const [now, setNow] = useState(() => new Date())
  const [searchValue, setSearchValue] = useState('')
  const [taskInput, setTaskInput] = useState('')
  const [focusDraft, setFocusDraft] = useState(newTab.focusText)
  const [isEditingFocus, setIsEditingFocus] = useState(false)
  const [showCustomize, setShowCustomize] = useState(false)
  const [showAddLink, setShowAddLink] = useState(false)
  const [linkTitle, setLinkTitle] = useState('')
  const [linkUrl, setLinkUrl] = useState('')
  const [linkError, setLinkError] = useState('')
  const [nameDraft, setNameDraft] = useState(newTab.displayName)

  useEffect(() => {
    const intervalId = setInterval(() => setNow(new Date()), 15000)
    return () => clearInterval(intervalId)
  }, [])

  useEffect(() => {
    setFocusDraft(newTab.focusText)
  }, [newTab.focusText])

  useEffect(() => {
    setNameDraft(newTab.displayName)
  }, [newTab.displayName])

  const updateNewTab = (partial) => window.api.newTabSet(partial)

  const handleSearch = (event) => {
    event.preventDefault()
    const target = resolveAddressInput(searchValue, searchEngine)
    if (target) {
      window.api.navigate(target)
    }
  }

  if (isIncognito) {
    return (
      <div className="ambient-canvas flex h-full flex-col items-center justify-center px-6 pb-14">
        <div className="w-full max-w-lg text-center">
          <div className="glass-panel mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl text-ink">
            <IncognitoIcon className="h-8 w-8" strokeWidth={1.5} />
          </div>

          <h1 className="font-display text-3xl font-semibold tracking-[-0.03em] text-ink">
            Private browsing
          </h1>
          <p className="mx-auto mt-2.5 max-w-md text-[13.5px] leading-relaxed text-ink-secondary">
            History, cookies, and site data stay in memory only and vanish as soon as your last private tab closes.
          </p>

          <form onSubmit={handleSearch} className="mt-8">
            <div className="glass-panel flex h-12 items-center gap-3 rounded-2xl px-4 transition-all focus-within:ring-2 focus-within:ring-[var(--accent-ring)]">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" className="h-4 w-4 shrink-0 text-ink-muted">
                <circle cx="9.25" cy="9.25" r="5.5" />
                <path strokeLinecap="round" d="m13.5 13.5 3 3" />
              </svg>
              <input
                type="text"
                value={searchValue}
                onChange={(event) => setSearchValue(event.target.value)}
                placeholder={`Search ${engineLabel} privately or enter address`}
                aria-label="Private search or enter address"
                spellCheck={false}
                autoFocus
                className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
              />
            </div>
          </form>

          <p className="mt-6 text-xs text-ink-muted">
            Bookmarks and files you download are still saved on your device.
          </p>
        </div>
      </div>
    )
  }

  const handleSaveFocus = (event) => {
    event.preventDefault()
    updateNewTab({ focusText: focusDraft.trim() })
    setIsEditingFocus(false)
  }

  const handleAddTask = (event) => {
    event.preventDefault()
    const text = taskInput.trim()
    if (!text) return
    updateNewTab({
      tasks: [...newTab.tasks, { id: crypto.randomUUID(), text, done: false }]
    })
    setTaskInput('')
  }

  const handleToggleTask = (id) => {
    updateNewTab({
      tasks: newTab.tasks.map((task) =>
        task.id === id ? { ...task, done: !task.done } : task
      )
    })
  }

  const handleDeleteTask = (id) => {
    updateNewTab({ tasks: newTab.tasks.filter((task) => task.id !== id) })
  }

  const handleClearDoneTasks = () => {
    updateNewTab({ tasks: newTab.tasks.filter((task) => !task.done) })
  }

  const handleAddQuickLink = (event) => {
    event.preventDefault()
    const rawUrl = linkUrl.trim()
    const candidate = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`
    if (!rawUrl || !isHttpUrl(candidate)) {
      setLinkError('Enter a valid URL (e.g. github.com).')
      return
    }
    const normalized = new URL(candidate).toString()
    const title = linkTitle.trim() || getDomain(normalized)
    updateNewTab({
      quickLinks: [...newTab.quickLinks, { id: crypto.randomUUID(), title, url: normalized }]
    })
    setLinkTitle('')
    setLinkUrl('')
    setLinkError('')
    setShowAddLink(false)
  }

  const handleRemoveQuickLink = (id) => {
    updateNewTab({ quickLinks: newTab.quickLinks.filter((link) => link.id !== id) })
  }

  const timeString = now.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
  const dateString = now.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  })
  const completedCount = newTab.tasks.filter((task) => task.done).length
  const progressPercent =
    newTab.tasks.length > 0 ? Math.round((completedCount / newTab.tasks.length) * 100) : 0

  return (
    <div className="ambient-canvas relative flex h-full flex-col overflow-hidden">
      {/* Top chrome row inside the canvas */}
      <div className="relative z-20 flex shrink-0 items-center justify-between px-6 pt-5">
        <div className="flex select-none items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-accent-contrast shadow-sm">
            <BackspaceLogo className="h-4 w-4" strokeWidth={1.9} />
          </span>
          <span className="font-display text-[13px] font-semibold tracking-tight text-ink">
            {BRAND.name}
          </span>
        </div>

        <div className="relative flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => window.api.runAction('new-incognito-tab')}
            className="glass-panel inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-medium text-ink-secondary transition-all hover:text-ink"
          >
            <IncognitoIcon className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Private</span>
          </button>
          <button
            type="button"
            onClick={() => window.api.runAction('open-settings')}
            className="glass-panel rounded-full px-3 py-1.5 text-[11.5px] font-medium text-ink-secondary transition-all hover:text-ink"
          >
            Themes
          </button>
          <button
            type="button"
            onClick={() => setShowCustomize((open) => !open)}
            aria-expanded={showCustomize}
            className={[
              'rounded-full px-3 py-1.5 text-[11.5px] font-medium transition-all',
              showCustomize
                ? 'bg-accent text-accent-contrast shadow-sm'
                : 'glass-panel text-ink-secondary hover:text-ink'
            ].join(' ')}
          >
            Customize
          </button>

          {showCustomize ? (
            <div className="glass-pop animate-pop-in absolute right-0 top-full z-30 mt-2 w-72 rounded-2xl p-4 text-left">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-ink">Customize New Tab</span>
                <button
                  type="button"
                  onClick={() => setShowCustomize(false)}
                  aria-label="Close"
                  className="flex h-6 w-6 items-center justify-center rounded-full text-ink-muted hover:bg-hover hover:text-ink"
                >
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-3 w-3">
                    <path strokeLinecap="round" d="M4.5 4.5l7 7m0-7-7 7" />
                  </svg>
                </button>
              </div>

              <form
                onSubmit={(event) => {
                  event.preventDefault()
                  updateNewTab({ displayName: nameDraft.trim() })
                }}
                className="mb-3"
              >
                <label htmlFor="newtab-name" className="mb-1.5 block text-[11.5px] font-medium text-ink-secondary">
                  Greeting name
                </label>
                <input
                  id="newtab-name"
                  type="text"
                  value={nameDraft}
                  onChange={(event) => setNameDraft(event.target.value)}
                  onBlur={() => updateNewTab({ displayName: nameDraft.trim() })}
                  placeholder="Enter your name"
                  maxLength={40}
                  className="h-8 w-full rounded-lg border border-line bg-field px-2.5 text-xs text-ink outline-none placeholder:text-ink-muted focus:border-accent"
                />
              </form>

              <div className="space-y-1 border-t border-line pt-3">
                {[
                  { key: 'showClock', label: 'Clock & date' },
                  { key: 'showFocus', label: 'Daily focus' },
                  { key: 'showQuickLinks', label: 'Quick links' },
                  { key: 'showBookmarks', label: 'Bookmarks' },
                  { key: 'showTasks', label: 'Daily tasks' }
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-hover"
                  >
                    <span>{item.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(newTab[item.key])}
                      onChange={() => updateNewTab({ [item.key]: !newTab[item.key] })}
                      className="h-3.5 w-3.5 accent-[var(--accent)]"
                    />
                  </label>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Scrollable atmospheric center */}
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
        <div className="mx-auto flex min-h-full w-full max-w-[660px] flex-col justify-center pb-3">
          {/* Clock & Greeting */}
          <div className="mb-5 text-center">
            {newTab.showClock ? (
              <>
                <div className="font-display text-[56px] font-semibold leading-none tracking-[-0.045em] text-ink tabular-nums sm:text-[64px]">
                  {timeString}
                </div>
                <div className="mt-1.5 text-[11px] font-medium tracking-[0.08em] text-ink-muted uppercase">
                  {dateString}
                </div>
              </>
            ) : null}

            <h1
              className={[
                'font-display tracking-tight',
                newTab.showClock
                  ? 'mt-2 text-[17px] font-medium text-ink-secondary'
                  : 'text-3xl font-semibold text-ink'
              ].join(' ')}
            >
              {getGreeting(now.getHours(), newTab.displayName)}
            </h1>

            {newTab.showFocus ? (
              <div className="mt-2 flex justify-center">
                {isEditingFocus ? (
                  <form onSubmit={handleSaveFocus} className="w-full max-w-sm">
                    <input
                      type="text"
                      value={focusDraft}
                      onChange={(event) => setFocusDraft(event.target.value)}
                      onBlur={() => {
                        updateNewTab({ focusText: focusDraft.trim() })
                        setIsEditingFocus(false)
                      }}
                      placeholder="What's your focus today?"
                      autoFocus
                      maxLength={140}
                      className="glass-panel h-8 w-full rounded-full px-4 text-center text-xs text-ink outline-none placeholder:text-ink-muted focus:ring-2 focus:ring-[var(--accent-ring)]"
                    />
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsEditingFocus(true)}
                    className="glass-panel inline-flex max-w-md items-center gap-2 rounded-full px-3.5 py-1 text-xs text-ink-secondary transition-all hover:text-ink"
                  >
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    <span className="truncate">
                      {newTab.focusText || 'Set today’s focus…'}
                    </span>
                  </button>
                )}
              </div>
            ) : null}
          </div>

          {/* Signature frosted search bar */}
          <form onSubmit={handleSearch} className="mb-5">
            <div className="glass-panel flex h-[46px] items-center gap-3 rounded-2xl px-4 transition-[box-shadow] focus-within:ring-2 focus-within:ring-[var(--accent-ring)]">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" className="h-[17px] w-[17px] shrink-0 text-accent">
                <circle cx="9.25" cy="9.25" r="5.5" />
                <path strokeLinecap="round" d="m13.5 13.5 3 3" />
              </svg>
              <input
                type="text"
                value={searchValue}
                onChange={(event) => setSearchValue(event.target.value)}
                placeholder={`Search ${engineLabel} or enter an address`}
                aria-label="Search or enter address"
                spellCheck={false}
                className="min-w-0 flex-1 bg-transparent text-[14.5px] text-ink outline-none placeholder:text-ink-muted"
              />
              <button
                type="submit"
                aria-label="Go"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent transition-colors hover:bg-accent hover:text-accent-contrast"
              >
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-3.5 w-3.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.5 8h9m0 0-3.25-3.25M12.5 8l-3.25 3.25" />
                </svg>
              </button>
            </div>
          </form>

          {/* Stylish hover-lift Quick Links */}
          {newTab.showQuickLinks ? (
            <section className="mb-4">
              <div className="mb-2 flex items-center justify-between px-1">
                <h2 className="text-[11.5px] font-semibold tracking-wide text-ink-secondary">
                  Quick links
                </h2>
                {newTab.quickLinks.length < 16 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddLink((open) => !open)
                      setLinkError('')
                    }}
                    className="text-[11.5px] font-medium text-accent transition-opacity hover:opacity-80"
                  >
                    {showAddLink ? 'Cancel' : '+ Add shortcut'}
                  </button>
                ) : null}
              </div>

              {showAddLink ? (
                <form onSubmit={handleAddQuickLink} className="glass-panel animate-pop-in mb-3 flex flex-wrap items-center gap-2 rounded-2xl p-2.5">
                  <input
                    type="text"
                    value={linkTitle}
                    onChange={(event) => setLinkTitle(event.target.value)}
                    placeholder="Label"
                    maxLength={40}
                    className="h-8 w-32 rounded-lg border border-line bg-field px-2.5 text-xs text-ink outline-none placeholder:text-ink-muted focus:border-accent"
                  />
                  <input
                    type="text"
                    value={linkUrl}
                    onChange={(event) => {
                      setLinkUrl(event.target.value)
                      if (linkError) setLinkError('')
                    }}
                    placeholder="github.com"
                    autoFocus
                    className="h-8 min-w-0 flex-1 rounded-lg border border-line bg-field px-2.5 text-xs text-ink outline-none placeholder:text-ink-muted focus:border-accent"
                  />
                  <button
                    type="submit"
                    className="h-8 rounded-lg bg-accent px-3.5 text-xs font-medium text-accent-contrast hover:opacity-90"
                  >
                    Save
                  </button>
                  {linkError ? (
                    <p className="w-full px-1 text-[11px] text-red-600 dark:text-red-400">{linkError}</p>
                  ) : null}
                </form>
              ) : null}

              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                {newTab.quickLinks.map((link) => (
                  <div key={link.id} className="group relative">
                    <button
                      type="button"
                      onClick={() => window.api.navigate(link.url)}
                      onMouseDown={(event) => {
                        if (event.button === 1) event.preventDefault()
                      }}
                      onAuxClick={(event) => {
                        if (event.button === 1) {
                          event.preventDefault()
                          window.api.createTab(link.url)
                        }
                      }}
                      title={link.url}
                      className="glass-panel flex w-full flex-col items-center gap-1.5 rounded-2xl px-2 py-2.5 text-center transition-transform duration-150 hover:-translate-y-0.5 hover:bg-elevated"
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface/80 transition-transform duration-150 group-hover:scale-105">
                        <QuickLinkIcon key={link.url} url={link.url} title={link.title} />
                      </span>
                      <span className="w-full truncate text-[11.5px] font-medium text-ink">
                        {link.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveQuickLink(link.id)}
                      aria-label={`Remove ${link.title}`}
                      className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-elevated text-ink-muted opacity-0 shadow-xs transition hover:text-ink group-hover:opacity-100"
                    >
                      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-2.5 w-2.5">
                        <path strokeLinecap="round" d="M4.5 4.5l7 7m0-7-7 7" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* Bookmarks as tiles */}
          {newTab.showBookmarks && bookmarks.length > 0 ? (
            <section className="mb-4">
              <div className="mb-2 flex items-center justify-between px-1">
                <h2 className="text-[11.5px] font-semibold tracking-wide text-ink-secondary">
                  Bookmarks
                </h2>
                <span className="text-[11px] tabular-nums text-ink-muted">
                  {bookmarks.length}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                {bookmarks.map((bookmark) => (
                  <button
                    key={bookmark.id}
                    type="button"
                    onClick={() => window.api.navigate(bookmark.url)}
                    onMouseDown={(event) => {
                      if (event.button === 1) event.preventDefault()
                    }}
                    onAuxClick={(event) => {
                      if (event.button === 1) {
                        event.preventDefault()
                        window.api.createTab(bookmark.url)
                      }
                    }}
                    title={bookmark.url}
                    className="glass-panel group flex w-full flex-col items-center gap-1.5 rounded-2xl px-2 py-2.5 text-center transition-transform duration-150 hover:-translate-y-0.5 hover:bg-elevated"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface/80 transition-transform duration-150 group-hover:scale-105">
                      <QuickLinkIcon key={bookmark.url} url={bookmark.url} title={bookmark.title} />
                    </span>
                    <span className="w-full truncate text-[11.5px] font-medium text-ink">
                      {bookmark.title || getDomain(bookmark.url)}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          {/* Frosted Daily Tasks card with accent progress strip */}
          {newTab.showTasks ? (
            <section className="glass-panel overflow-hidden rounded-2xl">
              {newTab.tasks.length > 0 ? (
                <div className="h-[2.5px] w-full bg-hover">
                  <div
                    style={{ width: `${progressPercent}%` }}
                    className="h-full bg-accent transition-all duration-300"
                  />
                </div>
              ) : null}

              <div className="p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h2 className="text-xs font-semibold text-ink">Daily tasks</h2>
                    {newTab.tasks.length > 0 ? (
                      <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10.5px] font-medium tabular-nums text-accent">
                        {completedCount}/{newTab.tasks.length}
                      </span>
                    ) : null}
                  </div>
                  {completedCount > 0 ? (
                    <button
                      type="button"
                      onClick={handleClearDoneTasks}
                      className="text-[11px] font-medium text-ink-muted transition-colors hover:text-ink"
                    >
                      Clear done
                    </button>
                  ) : null}
                </div>

                {newTab.tasks.length > 0 ? (
                  <ul className="mb-2.5 divide-y divide-line">
                    {newTab.tasks.map((task) => (
                      <li key={task.id} className="group flex items-center gap-2.5 py-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleTask(task.id)}
                          aria-label={task.done ? `Mark ${task.text} incomplete` : `Complete ${task.text}`}
                          className={[
                            'flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition-all',
                            task.done
                              ? 'border-accent bg-accent text-accent-contrast'
                              : 'border-line-strong bg-elevated/60 hover:border-accent'
                          ].join(' ')}
                        >
                          {task.done ? (
                            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.3" className="h-2.5 w-2.5">
                              <path strokeLinecap="round" strokeLinejoin="round" d="m3.5 8.5 3 3 6-6.5" />
                            </svg>
                          ) : null}
                        </button>
                        <span
                          onClick={() => handleToggleTask(task.id)}
                          className={[
                            'min-w-0 flex-1 cursor-pointer truncate text-[13px] transition-colors',
                            task.done ? 'text-ink-muted line-through' : 'text-ink'
                          ].join(' ')}
                        >
                          {task.text}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteTask(task.id)}
                          aria-label={`Delete ${task.text}`}
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-ink-muted opacity-0 transition hover:bg-hover hover:text-ink group-hover:opacity-100"
                        >
                          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-3 w-3">
                            <path strokeLinecap="round" d="M4.5 4.5l7 7m0-7-7 7" />
                          </svg>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}

                <form onSubmit={handleAddTask} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={taskInput}
                    onChange={(event) => setTaskInput(event.target.value)}
                    placeholder="Add a task for today…"
                    maxLength={160}
                    className="h-9 min-w-0 flex-1 rounded-xl border border-line bg-field/80 px-3 text-[13px] text-ink outline-none placeholder:text-ink-muted focus:border-accent focus:bg-elevated"
                  />
                  <button
                    type="submit"
                    disabled={!taskInput.trim()}
                    className="h-9 shrink-0 rounded-xl bg-accent px-4 text-xs font-medium text-accent-contrast transition-opacity hover:opacity-90 disabled:cursor-default disabled:opacity-35"
                  >
                    Add
                  </button>
                </form>
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  )
}
