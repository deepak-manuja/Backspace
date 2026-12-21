import { useMemo, useState } from 'react'
import { useHistory } from '../hooks/useHistory.js'

function getDayKey(timestamp) {
  const date = new Date(timestamp)
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

function formatDayHeading(timestamp) {
  const now = new Date()
  const todayKey = getDayKey(now.getTime())
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  const yesterdayKey = getDayKey(yesterday.getTime())
  const key = getDayKey(timestamp)

  if (key === todayKey) return 'Today'
  if (key === yesterdayKey) return 'Yesterday'

  return new Date(timestamp).toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit'
  })
}

function groupByDay(items) {
  const groups = []
  const groupMap = new Map()

  for (const item of items) {
    const key = getDayKey(item.visited_at)
    let group = groupMap.get(key)
    if (!group) {
      group = {
        key,
        heading: formatDayHeading(item.visited_at),
        items: []
      }
      groupMap.set(key, group)
      groups.push(group)
    }
    group.items.push(item)
  }

  return groups
}

export default function HistoryPage() {
  const { query, setQuery, items, isLoading, deleteItem, clearAll } = useHistory()
  const [confirmingClear, setConfirmingClear] = useState(false)

  const groups = useMemo(() => groupByDay(items), [items])

  const handleConfirmClear = async () => {
    await clearAll()
    setConfirmingClear(false)
  }

  return (
    <div className="h-full overflow-y-auto bg-surface px-8 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-display text-xl font-semibold tracking-tight text-ink">History</h1>

          {confirmingClear ? (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-ink-secondary">Clear all history?</span>
              <button
                type="button"
                onClick={() => setConfirmingClear(false)}
                className="rounded-md px-2 py-1 text-ink-secondary hover:bg-hover hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmClear}
                className="rounded-md bg-red-600 px-2.5 py-1 font-medium text-white hover:bg-red-700"
              >
                Clear
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingClear(true)}
              disabled={items.length === 0}
              className="rounded-md border border-line px-3 py-1 text-xs font-medium text-ink-secondary transition-colors hover:bg-hover hover:text-ink disabled:cursor-default disabled:opacity-35"
            >
              Clear all
            </button>
          )}
        </div>

        <div className="mb-8">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search history"
            aria-label="Search history"
            autoFocus
            className="glass-panel h-10 w-full rounded-xl px-3.5 text-[13.5px] text-ink outline-none transition-all placeholder:text-ink-muted focus:ring-2 focus:ring-[var(--accent-ring)]"
          />
        </div>

        {isLoading && items.length === 0 ? (
          <p className="py-12 text-center text-[13px] text-ink-muted">Loading…</p>
        ) : groups.length === 0 ? (
          <p className="py-12 text-center text-[13px] text-ink-muted">
            {query.trim() ? 'No matching history items.' : 'No browsing history yet.'}
          </p>
        ) : (
          <div className="space-y-8">
            {groups.map((group) => (
              <section key={group.key}>
                <h2 className="mb-2 text-[11.5px] font-medium text-ink-muted">
                  {group.heading}
                </h2>
                <ul className="divide-y divide-line border-y border-line">
                  {group.items.map((item) => {
                    const label = item.title || item.url
                    return (
                      <li
                        key={item.id}
                        className="group flex items-center gap-3 py-2.5 transition-colors"
                      >
                        <span className="w-16 shrink-0 text-[11.5px] tabular-nums text-ink-muted">
                          {formatTime(item.visited_at)}
                        </span>

                        <button
                          type="button"
                          onClick={() => window.api.navigate(item.url)}
                          className="min-w-0 flex-1 rounded-md px-1.5 py-0.5 text-left transition-colors hover:bg-hover"
                        >
                          <div className="truncate text-[13px] font-medium text-ink">
                            {label}
                          </div>
                          <div className="truncate text-[11.5px] text-ink-muted">
                            {item.url}
                            {item.visit_count > 1 ? ` · ${item.visit_count} visits` : ''}
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteItem(item.id)}
                          aria-label={`Delete ${label}`}
                          title="Delete"
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-ink-muted opacity-0 transition hover:bg-hover hover:text-ink group-hover:opacity-100"
                        >
                          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-3 w-3">
                            <path strokeLinecap="round" d="M4.5 4.5l7 7m0-7-7 7" />
                          </svg>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
