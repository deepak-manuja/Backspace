import { useBrowserStore, selectActiveTab } from '../store/useBrowserStore.js'
import { isHttpUrl } from '../lib/url.js'

export default function BookmarkButton() {
  const activeTab = useBrowserStore(selectActiveTab)
  const bookmarks = useBrowserStore((state) => state.bookmarks)

  const url = activeTab?.url ?? ''
  const canBookmark = isHttpUrl(url)
  const bookmarked = canBookmark && bookmarks.some((item) => item.url === url)

  const handleClick = () => {
    if (!canBookmark || !activeTab) return
    window.api.bookmarksToggle(activeTab.url, activeTab.title, activeTab.favicon)
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={!canBookmark}
      aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark this page'}
      aria-pressed={bookmarked}
      title={bookmarked ? 'Remove bookmark (Ctrl+D)' : 'Bookmark this page (Ctrl+D)'}
      className={[
        'flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-md transition-colors hover:bg-hover active:bg-press disabled:cursor-default disabled:opacity-25 disabled:hover:bg-transparent',
        bookmarked ? 'text-accent' : 'text-ink-secondary hover:text-ink'
      ].join(' ')}
    >
      <svg
        viewBox="0 0 20 20"
        fill={bookmarked ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.55"
        className="h-[15px] w-[15px]"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="m10 2.75 2.24 4.54 5.01.73-3.62 3.53.85 4.99L10 14.18l-4.48 2.36.85-4.99-3.62-3.53 5.01-.73L10 2.75Z"
        />
      </svg>
    </button>
  )
}
