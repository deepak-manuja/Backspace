import { useEffect } from 'react'
import TabStrip from './components/TabStrip.jsx'
import Toolbar from './components/Toolbar.jsx'
import BookmarksBar from './components/BookmarksBar.jsx'
import PageArea from './components/PageArea.jsx'
import DownloadsPanel from './components/DownloadsPanel.jsx'
import AiSidebar from './components/AiSidebar.jsx'
import { useBrowserStore, selectActiveTab } from './store/useBrowserStore.js'

export default function App() {
  const setTabsState = useBrowserStore((state) => state.setTabsState)
  const setBookmarks = useBrowserStore((state) => state.setBookmarks)
  const setSettings = useBrowserStore((state) => state.setSettings)
  const setNewTab = useBrowserStore((state) => state.setNewTab)
  const setDownloads = useBrowserStore((state) => state.setDownloads)
  const toggleDownloadsOpen = useBrowserStore((state) => state.toggleDownloadsOpen)
  const toggleAiSidebar = useBrowserStore((state) => state.toggleAiSidebar)
  const appendChatChunk = useBrowserStore((state) => state.appendChatChunk)
  const finishChatRequest = useBrowserStore((state) => state.finishChatRequest)
  const failChatRequest = useBrowserStore((state) => state.failChatRequest)
  const isDownloadsOpen = useBrowserStore((state) => state.isDownloadsOpen)
  const isAiSidebarOpen = useBrowserStore((state) => state.isAiSidebarOpen)
  const hasOpenOverlay = useBrowserStore((state) => state.openOverlayIds.length > 0)
  const theme = useBrowserStore((state) => state.settings.theme)
  const palette = useBrowserStore((state) => state.settings.palette)
  const accent = useBrowserStore((state) => state.settings.accent)
  const isIncognito = useBrowserStore((state) => Boolean(selectActiveTab(state)?.incognito))

  useEffect(() => {
    let active = true
    const unsubscribeTabs = window.api.onTabsState((tabsState) => {
      setTabsState(tabsState)
    })
    const unsubscribeBookmarks = window.api.onBookmarksChanged((bookmarks) => {
      setBookmarks(bookmarks)
    })
    const unsubscribeSettings = window.api.onSettingsChanged((settings) => {
      setSettings(settings)
    })
    const unsubscribeNewTab = window.api.onNewTabChanged((newTab) => {
      setNewTab(newTab)
    })
    const unsubscribeDownloads = window.api.onDownloadsChanged((downloads) => {
      setDownloads(downloads)
    })
    const unsubscribeToggleDownloads = window.api.onToggleDownloadsPanel(() => {
      toggleDownloadsOpen()
    })
    const unsubscribeToggleAi = window.api.onToggleAiSidebar(() => {
      toggleAiSidebar()
    })
    const unsubscribeAiChunk = window.api.onAiChunk(({ requestId, tabId, chunk }) => {
      appendChatChunk(tabId, requestId, chunk)
    })
    const unsubscribeAiDone = window.api.onAiDone(({ requestId, tabId, truncated, cancelled }) => {
      finishChatRequest(tabId, requestId, { truncated, cancelled })
    })
    const unsubscribeAiError = window.api.onAiError(({ requestId, tabId, message }) => {
      failChatRequest(tabId, requestId, message)
    })

    // Fetch current state once on mount so we don't miss events emitted before subscribing.
    window.api.getTabsState().then((tabsState) => {
      if (active && tabsState) setTabsState(tabsState)
    })
    window.api.bookmarksList().then((bookmarks) => {
      if (active && Array.isArray(bookmarks)) setBookmarks(bookmarks)
    })
    window.api.settingsGet().then((settings) => {
      if (active && settings) setSettings(settings)
    })
    window.api.newTabGet().then((newTab) => {
      if (active && newTab) setNewTab(newTab)
    })
    window.api.downloadsList().then((downloads) => {
      if (active && Array.isArray(downloads)) setDownloads(downloads)
    })

    return () => {
      active = false
      unsubscribeTabs()
      unsubscribeBookmarks()
      unsubscribeSettings()
      unsubscribeNewTab()
      unsubscribeDownloads()
      unsubscribeToggleDownloads()
      unsubscribeToggleAi()
      unsubscribeAiChunk()
      unsubscribeAiDone()
      unsubscribeAiError()
    }
  }, [
    setTabsState,
    setBookmarks,
    setSettings,
    setNewTab,
    setDownloads,
    toggleDownloadsOpen,
    toggleAiSidebar,
    appendChatChunk,
    finishChatRequest,
    failChatRequest
  ])

  // Apply palette, accent, dark class, and incognito stealth mode on <html>.
  useEffect(() => {
    const root = document.documentElement
    root.dataset.palette = palette || 'stone'
    root.dataset.accent = accent || 'tangerine'
    root.dataset.incognito = isIncognito ? 'true' : 'false'

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const applyTheme = () => {
      const isDark = isIncognito || theme === 'dark' || (theme === 'system' && media.matches)
      root.classList.toggle('dark', isDark)
    }

    applyTheme()
    if (isIncognito || theme !== 'system') return undefined

    media.addEventListener('change', applyTheme)
    return () => media.removeEventListener('change', applyTheme)
  }, [theme, palette, accent, isIncognito])

  useEffect(() => {
    window.api.setOverlayOpen(hasOpenOverlay)
  }, [hasOpenOverlay])

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-frame text-ink">
      <TabStrip />
      <Toolbar />
      <BookmarksBar />
      <div className="flex min-h-0 flex-1">
        <PageArea />
        {isDownloadsOpen ? <DownloadsPanel /> : null}
        {isAiSidebarOpen ? <AiSidebar /> : null}
      </div>
    </div>
  )
}
