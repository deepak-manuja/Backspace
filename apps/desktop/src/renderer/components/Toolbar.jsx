import { useBrowserStore, selectActiveTab } from '../store/useBrowserStore.js'
import AddressBar from './AddressBar.jsx'
import BookmarkButton from './BookmarkButton.jsx'
import MainMenu from './MainMenu.jsx'
import IncognitoIcon from './IncognitoIcon.jsx'

const navButtonClass =
  'flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-hover hover:text-ink active:bg-press disabled:cursor-default disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-ink-secondary'

export default function Toolbar() {
  const activeTab = useBrowserStore(selectActiveTab)
  const downloads = useBrowserStore((state) => state.downloads)
  const isDownloadsOpen = useBrowserStore((state) => state.isDownloadsOpen)
  const toggleDownloadsOpen = useBrowserStore((state) => state.toggleDownloadsOpen)
  const isAiSidebarOpen = useBrowserStore((state) => state.isAiSidebarOpen)
  const toggleAiSidebar = useBrowserStore((state) => state.toggleAiSidebar)

  const canGoBack = activeTab?.canGoBack ?? false
  const canGoForward = activeTab?.canGoForward ?? false
  const isLoading = activeTab?.isLoading ?? false
  const isIncognito = Boolean(activeTab?.incognito)
  const hasActiveDownload = downloads.some((item) => item.state === 'progressing')

  return (
    <header className="relative flex h-[44px] shrink-0 items-center gap-0.5 border-b border-line bg-chrome px-2.5">
      <button
        type="button"
        onClick={() => window.api.goBack()}
        disabled={!canGoBack}
        aria-label="Back"
        title="Back (Alt+Left)"
        className={navButtonClass}
      >
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-[15px] w-[15px]">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12.5 4.5 7 10l5.5 5.5" />
        </svg>
      </button>

      <button
        type="button"
        onClick={() => window.api.goForward()}
        disabled={!canGoForward}
        aria-label="Forward"
        title="Forward (Alt+Right)"
        className={navButtonClass}
      >
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-[15px] w-[15px]">
          <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 4.5 13 10l-5.5 5.5" />
        </svg>
      </button>

      {isLoading ? (
        <button
          type="button"
          onClick={() => window.api.stop()}
          aria-label="Stop"
          title="Stop"
          className={navButtonClass}
        >
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-[15px] w-[15px]">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5.5 5.5l9 9m0-9-9 9" />
          </svg>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => window.api.reload()}
          aria-label="Reload"
          title="Reload (Ctrl+R)"
          className={navButtonClass}
        >
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-[15px] w-[15px]">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.75 10a5.75 5.75 0 1 1-1.56-3.93m0-2.82v3.2h-3.2"
            />
          </svg>
        </button>
      )}

      <div className="mx-2 flex min-w-0 flex-1 items-center gap-2">
        <AddressBar />
        {isIncognito ? (
          <span
            title="Private browsing — history, cookies, and cache aren't saved"
            className="hidden shrink-0 items-center gap-1 rounded-md border border-line-strong bg-elevated px-2 py-1 text-[11px] font-medium text-ink sm:inline-flex"
          >
            <IncognitoIcon className="h-3 w-3" strokeWidth={1.7} />
            <span>Private</span>
          </span>
        ) : null}
      </div>

      <BookmarkButton />

      <span aria-hidden="true" className="mx-1 h-4 w-px bg-line" />

      <button
        type="button"
        onClick={toggleDownloadsOpen}
        aria-label="Downloads"
        aria-expanded={isDownloadsOpen}
        title="Downloads (Ctrl+J)"
        className={[
          navButtonClass,
          'relative',
          isDownloadsOpen ? 'bg-hover text-ink' : ''
        ].join(' ')}
      >
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.55" className="h-[15px] w-[15px]">
          <path strokeLinecap="round" strokeLinejoin="round" d="M10 3.5v8.75m0 0-3.25-3.25M10 12.25l3.25-3.25M4 14.5v1a1.5 1.5 0 0 0 1.5 1.5h9a1.5 1.5 0 0 0 1.5-1.5v-1" />
        </svg>
        {hasActiveDownload ? (
          <span
            aria-label="Download in progress"
            className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-accent ring-2 ring-chrome"
          />
        ) : null}
      </button>

      <button
        type="button"
        onClick={toggleAiSidebar}
        aria-label="Backspace AI"
        aria-expanded={isAiSidebarOpen}
        title="Backspace AI (Ctrl+Shift+Y)"
        className={[
          navButtonClass,
          isAiSidebarOpen ? 'bg-accent-soft text-accent hover:bg-accent-soft hover:text-accent' : ''
        ].join(' ')}
      >
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" className="h-[15px] w-[15px]">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M10 2.75 11.9 7.1 16.25 9l-4.35 1.9L10 15.25 8.1 10.9 3.75 9l4.35-1.9L10 2.75Z"
          />
        </svg>
      </button>

      <MainMenu />

      {isLoading ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden"
        >
          <div className="loading-sweep h-full w-1/3 bg-accent" />
        </div>
      ) : null}
    </header>
  )
}
