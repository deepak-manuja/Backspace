import { WebContentsView, app, session } from 'electron'
import { BRAND } from '../renderer/lib/brand.js'
import {
  DEFAULT_URL,
  NEW_TAB_URL,
  HISTORY_URL,
  SETTINGS_URL,
  isHttpUrl,
  isInternalUrl
} from '../renderer/lib/url.js'
import { IPC } from '../renderer/lib/ipc-channels.js'
import { registerShortcuts } from './shortcuts.js'
import { MAX_PAGE_TEXT_CHARS } from './ai/config.js'

export const isAllowedNavigationUrl = isHttpUrl

const INCOGNITO_PARTITION = 'backspace-incognito'

const INTERNAL_TITLES = {
  [NEW_TAB_URL]: 'New Tab',
  [HISTORY_URL]: 'History',
  [SETTINGS_URL]: 'Settings'
}

const ZOOM_STEP = 0.5
const MIN_ZOOM = -5
const MAX_ZOOM = 5

function sanitizeBounds(raw) {
  if (!raw || typeof raw !== 'object') return null
  const { x, y, width, height } = raw
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(width) ||
    !Number.isFinite(height)
  ) {
    return null
  }
  return {
    x: Math.max(0, Math.round(x)),
    y: Math.max(0, Math.round(y)),
    width: Math.max(0, Math.round(width)),
    height: Math.max(0, Math.round(height))
  }
}

function getOrigin(url) {
  try {
    return new URL(url).origin
  } catch {
    return ''
  }
}

function disposeTabView(tab) {
  if (!tab.view) return
  const { webContents } = tab.view
  if (!webContents.isDestroyed()) {
    webContents.removeAllListeners()
    webContents.close()
  }
  tab.view = null
}

export class TabManager {
  constructor(mainWindow, callbacks = {}) {
    this.mainWindow = mainWindow
    this.onHistoryVisit = callbacks.onHistoryVisit ?? null
    this.onHistoryTitle = callbacks.onHistoryTitle ?? null
    this.onToggleBookmark = callbacks.onToggleBookmark ?? null
    this.onFocusAddressBar = callbacks.onFocusAddressBar ?? null
    this.onToggleDownloads = callbacks.onToggleDownloads ?? null
    this.onToggleAiSidebar = callbacks.onToggleAiSidebar ?? null
    this.onTabClosed = callbacks.onTabClosed ?? null
    this.onIncognitoSession = callbacks.onIncognitoSession ?? null
    this.onActiveTabChanged = callbacks.onActiveTabChanged ?? null
    this.getHomepage = callbacks.getHomepage ?? (() => DEFAULT_URL)
    this.tabs = []
    this.activeTabId = null
    this.nextId = 1
    this.viewBounds = null
    // Insets between the active WebContentsView edges and mainWindow's content area,
    // used to keep bounds locked during resize, maximize, and restore.
    this.viewInsets = null
    this.attachedView = null
    this.overlayOpen = false
    this.incognitoSession = null
  }

  getIncognitoSession() {
    if (!this.incognitoSession) {
      // No "persist:" prefix keeps cookies, storage, and cache strictly in memory.
      this.incognitoSession = session.fromPartition(INCOGNITO_PARTITION)
      this.onIncognitoSession?.(this.incognitoSession)
    }
    return this.incognitoSession
  }

  clearIncognitoData() {
    if (!this.incognitoSession) return
    const target = this.incognitoSession
    Promise.allSettled([
      target.clearStorageData?.(),
      target.clearCache?.(),
      target.clearAuthCache?.()
    ]).catch(() => {})
  }

  getActiveTab() {
    return this.tabs.find((tab) => tab.id === this.activeTabId) ?? null
  }

  getDefaultUrl() {
    const homepage = this.getHomepage()
    return isHttpUrl(homepage) ? homepage : DEFAULT_URL
  }

  getState() {
    return {
      tabs: this.tabs.map(
        ({ id, view, title, url, favicon, isLoading, canGoBack, canGoForward, incognito }) => {
          const hasView = Boolean(view && !view.webContents.isDestroyed())
          const zoomPercent = hasView ? Math.round(view.webContents.getZoomFactor() * 100) : 100
          return {
            id,
            title,
            url,
            favicon,
            isLoading,
            canGoBack,
            canGoForward,
            hasView,
            zoomPercent,
            incognito: Boolean(incognito)
          }
        }
      ),
      activeTabId: this.activeTabId
    }
  }

  updateWindowTitle() {
    if (this.mainWindow.isDestroyed()) return
    const active = this.getActiveTab()
    const trimmed = active?.title.trim() ?? ''
    this.mainWindow.setTitle(trimmed ? `${trimmed} - ${BRAND.name}` : BRAND.name)
  }

  emitState() {
    this.updateWindowTitle()
    this.onActiveTabChanged?.(this.getActiveTab())
    if (this.mainWindow.isDestroyed() || this.mainWindow.webContents.isDestroyed()) {
      return
    }
    this.mainWindow.webContents.send(IPC.TABS_STATE, this.getState())
  }

  attachActiveView() {
    if (this.mainWindow.isDestroyed()) return
    const active = this.getActiveTab()
    const nextView = active?.view ?? null

    if (this.attachedView && this.attachedView !== nextView) {
      this.mainWindow.contentView.removeChildView(this.attachedView)
      this.attachedView = null
    }

    // Internal tabs (backspace://newtab, backspace://history, backspace://settings) have no WebContentsView.
    if (!nextView || nextView.webContents.isDestroyed()) return

    nextView.setBounds(this.viewBounds ?? { x: 0, y: 0, width: 0, height: 0 })
    if (this.attachedView !== nextView) {
      this.mainWindow.contentView.addChildView(nextView)
      this.attachedView = nextView
    }
    nextView.setVisible(!this.overlayOpen)
    this.syncBoundsToWindow()
  }

  setOverlayOpen(isOpen) {
    this.overlayOpen = Boolean(isOpen)
    if (this.attachedView && !this.attachedView.webContents.isDestroyed()) {
      this.attachedView.setVisible(!this.overlayOpen)
    }
  }

  setBounds(rawBounds) {
    if (this.mainWindow.isDestroyed()) return
    const bounds = sanitizeBounds(rawBounds)
    if (!bounds) return

    this.viewBounds = bounds
    const [contentWidth, contentHeight] = this.mainWindow.getContentSize()
    this.viewInsets = {
      left: bounds.x,
      top: bounds.y,
      right: Math.max(0, contentWidth - bounds.x - bounds.width),
      bottom: Math.max(0, contentHeight - bounds.y - bounds.height)
    }

    if (this.attachedView && !this.attachedView.webContents.isDestroyed()) {
      this.attachedView.setBounds(bounds)
    }
  }

  syncBoundsToWindow() {
    if (!this.viewInsets || !this.attachedView) return
    if (this.mainWindow.isDestroyed() || this.attachedView.webContents.isDestroyed()) return

    const [contentWidth, contentHeight] = this.mainWindow.getContentSize()
    const nextBounds = {
      x: this.viewInsets.left,
      y: this.viewInsets.top,
      width: Math.max(0, contentWidth - this.viewInsets.left - this.viewInsets.right),
      height: Math.max(0, contentHeight - this.viewInsets.top - this.viewInsets.bottom)
    }
    this.viewBounds = nextBounds
    this.attachedView.setBounds(nextBounds)
  }

  syncTabState(tab, overrides = {}) {
    if (!this.tabs.includes(tab) || !tab.view || tab.view.webContents.isDestroyed()) return

    const wc = tab.view.webContents
    const nextUrl = overrides.url ?? (wc.getURL() || tab.url)
    if (overrides.favicon !== undefined) {
      tab.favicon = overrides.favicon
    } else if (overrides.resetFaviconOnOriginChange && getOrigin(nextUrl) !== getOrigin(tab.url)) {
      tab.favicon = ''
    }

    tab.url = nextUrl
    tab.title = overrides.title ?? wc.getTitle()
    tab.isLoading = overrides.isLoading ?? wc.isLoading()
    tab.canGoBack = wc.navigationHistory.canGoBack()
    tab.canGoForward = wc.navigationHistory.canGoForward()

    this.emitState()
  }

  createWebContentsView({ incognito = false } = {}) {
    const view = new WebContentsView({
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        devTools: !app.isPackaged,
        ...(incognito ? { session: this.getIncognitoSession() } : {})
      }
    })
    if (app.isPackaged) {
      view.webContents.on('devtools-opened', () => {
        view.webContents.closeDevTools()
      })
    }
    view.setBounds(this.viewBounds ?? { x: 0, y: 0, width: 0, height: 0 })
    return view
  }

  attachTabListeners(tab) {
    const wc = tab.view.webContents

    // Never open a new Electron window; route popup/target=_blank links into a tab
    // that inherits the opener's incognito mode.
    wc.setWindowOpenHandler(({ url }) => {
      if (isAllowedNavigationUrl(url)) {
        this.createTab(url, { activate: true, incognito: tab.incognito })
      }
      return { action: 'deny' }
    })

    registerShortcuts(wc, this)

    wc.on('did-start-loading', () => {
      this.syncTabState(tab, { isLoading: true })
    })

    wc.on('did-stop-loading', () => {
      this.syncTabState(tab, { isLoading: false })
    })

    wc.on('did-navigate', (_event, url) => {
      this.syncTabState(tab, { url, resetFaviconOnOriginChange: true })
      if (!tab.incognito) {
        // Pass an empty title on full navigation because wc.getTitle() can still be the previous page.
        this.onHistoryVisit?.(url, '')
      }
    })

    wc.on('did-navigate-in-page', (_event, url, isMainFrame) => {
      if (isMainFrame) {
        this.syncTabState(tab, { url })
        if (!tab.incognito) {
          this.onHistoryVisit?.(url, wc.getTitle())
        }
      }
    })

    wc.on('did-redirect-navigation', (details) => {
      if (details.isMainFrame) {
        this.syncTabState(tab, { url: details.url, resetFaviconOnOriginChange: true })
      }
    })

    wc.on('did-finish-load', () => {
      this.syncTabState(tab)
    })

    wc.on('did-fail-load', () => {
      this.syncTabState(tab)
    })

    wc.on('page-title-updated', (_event, title) => {
      this.syncTabState(tab, { title })
      if (!tab.incognito) {
        this.onHistoryTitle?.(wc.getURL() || tab.url, title)
      }
    })

    wc.on('page-favicon-updated', (_event, favicons) => {
      this.syncTabState(tab, { favicon: favicons[0] ?? '' })
    })
  }

  createTab(rawUrl = NEW_TAB_URL, { activate = true, incognito = false } = {}) {
    if (this.mainWindow.isDestroyed()) return null

    if (isInternalUrl(rawUrl)) {
      const tab = {
        id: this.nextId++,
        view: null,
        title: incognito && rawUrl === NEW_TAB_URL ? 'Private Tab' : INTERNAL_TITLES[rawUrl] ?? '',
        url: rawUrl,
        favicon: '',
        isLoading: false,
        canGoBack: false,
        canGoForward: false,
        incognito: Boolean(incognito)
      }
      this.tabs.push(tab)
      if (activate || this.activeTabId === null) {
        this.activeTabId = tab.id
        this.attachActiveView()
      }
      this.emitState()
      return tab
    }

    const fallbackUrl = this.getDefaultUrl()
    const targetUrl = isAllowedNavigationUrl(rawUrl) ? rawUrl : fallbackUrl
    const view = this.createWebContentsView({ incognito: Boolean(incognito) })

    const tab = {
      id: this.nextId++,
      view,
      title: '',
      url: targetUrl,
      favicon: '',
      isLoading: false,
      canGoBack: false,
      canGoForward: false,
      incognito: Boolean(incognito)
    }

    this.tabs.push(tab)
    this.attachTabListeners(tab)

    if (activate || this.activeTabId === null) {
      this.activeTabId = tab.id
      this.attachActiveView()
    }

    this.emitState()
    view.webContents.loadURL(targetUrl).catch(() => {})
    return tab
  }

  createIncognitoTab(rawUrl = NEW_TAB_URL) {
    return this.createTab(rawUrl, { activate: true, incognito: true })
  }

  openHistoryTab() {
    return this.createTab(HISTORY_URL, { activate: true })
  }

  openSettingsTab() {
    return this.createTab(SETTINGS_URL, { activate: true })
  }

  openHomepage() {
    this.navigate(this.getDefaultUrl())
  }

  toggleActiveBookmark() {
    const active = this.getActiveTab()
    if (!active || !isHttpUrl(active.url)) return
    this.onToggleBookmark?.({
      url: active.url,
      title: active.title,
      favicon: active.favicon
    })
  }

  focusAddressBar() {
    if (this.mainWindow.isDestroyed() || this.mainWindow.webContents.isDestroyed()) return
    // Return OS keyboard focus from WebContentsView to the chrome renderer before focusing the input.
    this.mainWindow.webContents.focus()
    this.onFocusAddressBar?.()
  }

  toggleDownloadsPanel() {
    this.onToggleDownloads?.()
  }

  toggleAiSidebar() {
    this.onToggleAiSidebar?.()
  }

  async extractActivePageText() {
    const active = this.getActiveTab()
    if (
      !active ||
      !active.view ||
      active.view.webContents.isDestroyed() ||
      !isHttpUrl(active.url)
    ) {
      return {
        ok: false,
        reason: 'Backspace AI can only read http:// and https:// web pages. Open a website first.'
      }
    }

    try {
      const extracted = await active.view.webContents.executeJavaScript(
        `(() => {
          const raw = document.body ? document.body.innerText : '';
          return {
            title: typeof document.title === 'string' ? document.title : '',
            url: typeof location.href === 'string' ? location.href : '',
            text: typeof raw === 'string' ? raw : ''
          };
        })()`,
        false
      )

      const normalized = (extracted?.text ?? '')
        .replace(/\r\n/g, '\n')
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim()

      if (!normalized) {
        return {
          ok: false,
          reason: 'This page does not appear to have any readable text yet.'
        }
      }

      const truncated = normalized.length > MAX_PAGE_TEXT_CHARS
      const text = truncated ? normalized.slice(0, MAX_PAGE_TEXT_CHARS) : normalized

      return {
        ok: true,
        title: extracted?.title || active.title,
        url: extracted?.url || active.url,
        text,
        truncated
      }
    } catch {
      return {
        ok: false,
        reason: 'Could not read text from this page right now. Try again after it finishes loading.'
      }
    }
  }

  toggleFullscreen() {
    if (this.mainWindow.isDestroyed()) return
    this.mainWindow.setFullScreen(!this.mainWindow.isFullScreen())
  }

  switchTab(tabId) {
    if (tabId === this.activeTabId) return
    if (!this.tabs.some((tab) => tab.id === tabId)) return

    this.activeTabId = tabId
    this.attachActiveView()
    this.emitState()
  }

  switchRelative(delta) {
    if (this.tabs.length <= 1) return
    const currentIndex = this.tabs.findIndex((tab) => tab.id === this.activeTabId)
    if (currentIndex === -1) return
    const nextIndex = (currentIndex + delta + this.tabs.length) % this.tabs.length
    this.switchTab(this.tabs[nextIndex].id)
  }

  switchToIndex(index) {
    if (index < 0 || index >= this.tabs.length) return
    this.switchTab(this.tabs[index].id)
  }

  switchToLast() {
    if (this.tabs.length === 0) return
    this.switchTab(this.tabs[this.tabs.length - 1].id)
  }

  closeTab(tabId) {
    const index = this.tabs.findIndex((tab) => tab.id === tabId)
    if (index === -1) return

    const [closedTab] = this.tabs.splice(index, 1)
    this.onTabClosed?.(tabId)

    if (closedTab.view && this.attachedView === closedTab.view) {
      if (!this.mainWindow.isDestroyed()) {
        this.mainWindow.contentView.removeChildView(closedTab.view)
      }
      this.attachedView = null
    }
    disposeTabView(closedTab)

    // Wipe ephemeral incognito cookies/cache as soon as the final private tab closes.
    if (closedTab.incognito && !this.tabs.some((tab) => tab.incognito)) {
      this.clearIncognitoData()
    }

    // Keep the window non-empty by immediately replacing the final tab.
    if (this.tabs.length === 0) {
      this.activeTabId = null
      this.createTab(NEW_TAB_URL, { activate: true })
      return
    }

    if (this.activeTabId === tabId) {
      const nextTab = this.tabs[Math.min(index, this.tabs.length - 1)]
      this.activeTabId = nextTab.id
      this.attachActiveView()
    }

    this.emitState()
  }

  closeActiveTab() {
    if (this.activeTabId !== null) {
      this.closeTab(this.activeTabId)
    }
  }

  navigate(rawUrl) {
    const active = this.getActiveTab()
    if (!active) return

    if (isInternalUrl(rawUrl)) {
      if (active.view && this.attachedView === active.view && !this.mainWindow.isDestroyed()) {
        this.mainWindow.contentView.removeChildView(active.view)
        this.attachedView = null
      }
      disposeTabView(active)
      active.url = rawUrl
      active.title =
        active.incognito && rawUrl === NEW_TAB_URL ? 'Private Tab' : INTERNAL_TITLES[rawUrl] ?? ''
      active.favicon = ''
      active.isLoading = false
      active.canGoBack = false
      active.canGoForward = false
      this.attachActiveView()
      this.emitState()
      return
    }

    if (!isAllowedNavigationUrl(rawUrl)) return

    if (!active.view || active.view.webContents.isDestroyed()) {
      active.view = this.createWebContentsView({ incognito: active.incognito })
      active.url = rawUrl
      active.title = ''
      active.favicon = ''
      active.isLoading = false
      active.canGoBack = false
      active.canGoForward = false
      this.attachTabListeners(active)
      this.attachActiveView()
      this.emitState()
    }

    active.view.webContents.loadURL(rawUrl).catch(() => {})
  }

  goBack() {
    const active = this.getActiveTab()
    if (!active?.view || active.view.webContents.isDestroyed()) return
    const history = active.view.webContents.navigationHistory
    if (history.canGoBack()) {
      history.goBack()
    }
  }

  goForward() {
    const active = this.getActiveTab()
    if (!active?.view || active.view.webContents.isDestroyed()) return
    const history = active.view.webContents.navigationHistory
    if (history.canGoForward()) {
      history.goForward()
    }
  }

  reload() {
    const active = this.getActiveTab()
    if (!active?.view || active.view.webContents.isDestroyed()) return
    active.view.webContents.reload()
  }

  hardReload() {
    const active = this.getActiveTab()
    if (!active?.view || active.view.webContents.isDestroyed()) return
    active.view.webContents.reloadIgnoringCache()
  }

  stop() {
    const active = this.getActiveTab()
    if (!active?.view || active.view.webContents.isDestroyed()) return
    active.view.webContents.stop()
  }

  zoomIn() {
    const active = this.getActiveTab()
    if (!active?.view || active.view.webContents.isDestroyed()) return
    const next = Math.min(MAX_ZOOM, active.view.webContents.getZoomLevel() + ZOOM_STEP)
    active.view.webContents.setZoomLevel(next)
    this.emitState()
  }

  zoomOut() {
    const active = this.getActiveTab()
    if (!active?.view || active.view.webContents.isDestroyed()) return
    const next = Math.max(MIN_ZOOM, active.view.webContents.getZoomLevel() - ZOOM_STEP)
    active.view.webContents.setZoomLevel(next)
    this.emitState()
  }

  zoomReset() {
    const active = this.getActiveTab()
    if (!active?.view || active.view.webContents.isDestroyed()) return
    active.view.webContents.setZoomLevel(0)
    this.emitState()
  }

  destroyAll() {
    if (this.attachedView && !this.mainWindow.isDestroyed()) {
      this.mainWindow.contentView.removeChildView(this.attachedView)
    }
    this.attachedView = null

    for (const tab of this.tabs) {
      disposeTabView(tab)
    }
    if (this.incognitoSession) {
      this.clearIncognitoData()
    }
    this.tabs = []
    this.activeTabId = null
    this.viewBounds = null
    this.viewInsets = null
  }
}
