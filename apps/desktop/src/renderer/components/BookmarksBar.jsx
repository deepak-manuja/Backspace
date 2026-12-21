import { useState } from 'react'
import { useBrowserStore } from '../store/useBrowserStore.js'

function BookmarkChip({ bookmark, isConfirmingDelete, onRequestDelete, onCancelDelete }) {
  const [failedFavicon, setFailedFavicon] = useState(null)
  const label = bookmark.title || bookmark.url
  const showFavicon = bookmark.favicon && failedFavicon !== bookmark.favicon

  if (isConfirmingDelete) {
    return (
      <div className="flex h-6 shrink-0 items-center gap-1 rounded-md border border-red-400/40 bg-red-500/10 px-2 text-xs">
        <span className="max-w-28 truncate font-medium text-red-600 dark:text-red-400">{label}</span>
        <button
          type="button"
          onClick={() => {
            window.api.bookmarksDelete(bookmark.id)
            onCancelDelete()
          }}
          className="rounded px-1.5 py-0.5 text-[11px] font-medium text-white bg-red-600 hover:bg-red-700"
        >
          Delete
        </button>
        <button
          type="button"
          onClick={onCancelDelete}
          className="rounded px-1 py-0.5 text-[11px] text-ink-secondary hover:bg-hover"
        >
          Cancel
        </button>
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={() => window.api.navigate(bookmark.url)}
      onMouseDown={(event) => {
        if (event.button === 1) {
          event.preventDefault()
        }
      }}
      onAuxClick={(event) => {
        if (event.button === 1) {
          event.preventDefault()
          window.api.createTab(bookmark.url)
        }
      }}
      onContextMenu={(event) => {
        event.preventDefault()
        onRequestDelete()
      }}
      title={`${label}\n${bookmark.url}\nClick: open · Middle-click: new tab · Right-click: delete`}
      className="flex h-6 max-w-44 shrink-0 items-center gap-1.5 rounded-md px-2 text-[11.5px] font-medium text-ink-secondary transition-colors hover:bg-hover hover:text-ink active:bg-press"
    >
      {showFavicon ? (
        <img
          src={bookmark.favicon}
          alt=""
          onError={() => setFailedFavicon(bookmark.favicon)}
          className="h-3.5 w-3.5 shrink-0 rounded-xs object-contain"
        />
      ) : (
        <svg
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          className="h-3.5 w-3.5 shrink-0 text-ink-muted"
        >
          <circle cx="10" cy="10" r="6.75" />
          <path d="M3.5 10h13M10 3.25c1.9 1.9 2.9 4.2 2.9 6.75s-1 4.85-2.9 6.75c-1.9-1.9-2.9-4.2-2.9-6.75s1-4.85 2.9-6.75Z" />
        </svg>
      )}
      <span className="truncate">{label}</span>
    </button>
  )
}

export default function BookmarksBar() {
  const bookmarks = useBrowserStore((state) => state.bookmarks)
  const showBookmarksBar = useBrowserStore((state) => state.showBookmarksBar)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  if (!showBookmarksBar || bookmarks.length === 0) return null

  return (
    <nav
      aria-label="Bookmarks"
      className="no-scrollbar flex shrink-0 items-center gap-1 overflow-x-auto border-b border-line bg-chrome px-2.5 py-1"
    >
      {bookmarks.map((bookmark) => (
        <BookmarkChip
          key={bookmark.id}
          bookmark={bookmark}
          isConfirmingDelete={confirmDeleteId === bookmark.id}
          onRequestDelete={() => setConfirmDeleteId(bookmark.id)}
          onCancelDelete={() => setConfirmDeleteId(null)}
        />
      ))}
    </nav>
  )
}
