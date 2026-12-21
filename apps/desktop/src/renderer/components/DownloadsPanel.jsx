import { useState } from 'react'
import { useBrowserStore } from '../store/useBrowserStore.js'
import { useOverlayOpen } from '../hooks/useOverlayOpen.js'

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  const value = bytes / 1024 ** exponent
  return `${value >= 10 || exponent === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[exponent]}`
}

function getDownloadMeta(item) {
  if (item.state === 'progressing') {
    const progress =
      item.totalBytes > 0
        ? `${formatBytes(item.receivedBytes)} / ${formatBytes(item.totalBytes)}`
        : formatBytes(item.receivedBytes)
    const speed = item.speedBytesPerSec > 0 ? ` · ${formatBytes(item.speedBytesPerSec)}/s` : ''
    return `${progress}${speed}`
  }

  if (item.state === 'completed') {
    return `${formatBytes(item.totalBytes || item.receivedBytes)} · Completed`
  }

  if (item.state === 'cancelled') return 'Cancelled'
  return 'Interrupted'
}

const actionBtnClass =
  'rounded px-1.5 py-0.5 text-[11px] font-medium text-ink-secondary transition-colors hover:bg-hover hover:text-ink'

export default function DownloadsPanel() {
  const downloads = useBrowserStore((state) => state.downloads)
  const setDownloadsOpen = useBrowserStore((state) => state.setDownloadsOpen)
  const [openError, setOpenError] = useState(null)

  useOverlayOpen(true)

  const handleOpen = async (id) => {
    setOpenError(null)
    const result = await window.api.downloadsOpen(id)
    if (!result?.opened && result?.error) {
      setOpenError({ id, message: result.error })
    }
  }

  return (
    <aside
      aria-label="Downloads"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          setDownloadsOpen(false)
        }
      }}
      className="flex h-full w-80 shrink-0 flex-col border-l border-line bg-chrome"
    >
      <div className="flex h-[44px] shrink-0 items-center justify-between border-b border-line px-3.5">
        <h2 className="text-[13px] font-semibold text-ink">Downloads</h2>
        <button
          type="button"
          onClick={() => setDownloadsOpen(false)}
          aria-label="Close downloads"
          title="Close (Ctrl+J)"
          className="flex h-6 w-6 items-center justify-center rounded text-ink-muted transition-colors hover:bg-hover hover:text-ink"
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-3.5 w-3.5">
            <path strokeLinecap="round" d="M4.5 4.5l7 7m0-7-7 7" />
          </svg>
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
        {downloads.length === 0 ? (
          <p className="py-12 text-center text-[12.5px] text-ink-muted">No downloads yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {downloads.map((item) => {
              const hasKnownTotal = item.totalBytes > 0
              const percent = hasKnownTotal
                ? Math.min(100, Math.round((item.receivedBytes / item.totalBytes) * 100))
                : item.state === 'completed'
                  ? 100
                  : 0

              return (
                <li key={item.id} className="py-3">
                  <div className="truncate text-[12.5px] font-medium text-ink" title={item.filename}>
                    {item.filename}
                  </div>
                  <div className="mt-0.5 text-[11px] tabular-nums text-ink-muted">
                    {getDownloadMeta(item)}
                  </div>

                  <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-hover">
                    {item.state === 'progressing' && !hasKnownTotal ? (
                      <div className="h-full w-1/2 animate-pulse rounded-full bg-accent" />
                    ) : (
                      <div
                        style={{ width: `${percent}%` }}
                        className={[
                          'h-full rounded-full transition-all',
                          item.state === 'completed'
                            ? 'bg-emerald-500'
                            : item.state === 'progressing'
                              ? 'bg-accent'
                              : 'bg-ink-muted'
                        ].join(' ')}
                      />
                    )}
                  </div>

                  {openError?.id === item.id ? (
                    <p className="mt-1.5 text-[11px] text-red-600 dark:text-red-400">
                      {openError.message}
                    </p>
                  ) : null}

                  <div className="mt-2 flex flex-wrap items-center gap-1">
                    {item.state === 'progressing' ? (
                      <button type="button" onClick={() => window.api.downloadsCancel(item.id)} className={actionBtnClass}>
                        Cancel
                      </button>
                    ) : null}

                    {item.state === 'completed' ? (
                      <button type="button" onClick={() => handleOpen(item.id)} className={actionBtnClass}>
                        Open
                      </button>
                    ) : null}

                    {item.savePath ? (
                      <button type="button" onClick={() => window.api.downloadsShowInFolder(item.id)} className={actionBtnClass}>
                        Show in folder
                      </button>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => window.api.downloadsRemove(item.id)}
                      className="ml-auto rounded px-1.5 py-0.5 text-[11px] text-ink-muted transition-colors hover:bg-hover hover:text-ink"
                    >
                      Remove
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </aside>
  )
}
