import { useBounds } from '../hooks/useBounds.js'
import { useBrowserStore, selectActiveTab } from '../store/useBrowserStore.js'
import { NEW_TAB_URL, HISTORY_URL, SETTINGS_URL } from '../lib/url.js'
import NewTabPage from './NewTabPage.jsx'
import HistoryPage from './HistoryPage.jsx'
import SettingsPage from './SettingsPage.jsx'

// Reports pixel bounds so main places the active WebContentsView here, and renders
// internal React pages (newtab, history, settings) when no WebContentsView is attached.
export default function PageArea() {
  const ref = useBounds()
  const activeUrl = useBrowserStore((state) => selectActiveTab(state)?.url ?? '')

  return (
    <div ref={ref} className="min-h-0 min-w-0 flex-1 bg-surface">
      {activeUrl === NEW_TAB_URL ? (
        <NewTabPage />
      ) : activeUrl === HISTORY_URL ? (
        <HistoryPage />
      ) : activeUrl === SETTINGS_URL ? (
        <SettingsPage />
      ) : null}
    </div>
  )
}
