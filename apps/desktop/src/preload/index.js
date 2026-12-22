import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../renderer/lib/ipc-channels.js'

// Expose only an explicit whitelist to the renderer so it never gets direct
// Electron or Node.js access.
contextBridge.exposeInMainWorld('api', {
  // Layout
  setBounds: (bounds) => ipcRenderer.send(IPC.VIEW_SET_BOUNDS, bounds),
  setOverlayOpen: (isOpen) => ipcRenderer.send(IPC.VIEW_SET_OVERLAY_OPEN, isOpen),
  runAction: (action) => ipcRenderer.send(IPC.SHORTCUT_RUN_ACTION, action),

  // Tabs
  createTab: (url, options) => ipcRenderer.send(IPC.TABS_CREATE, url, options),
  closeTab: (tabId) => ipcRenderer.send(IPC.TABS_CLOSE, tabId),
  switchTab: (tabId) => ipcRenderer.send(IPC.TABS_SWITCH, tabId),
  getTabsState: () => ipcRenderer.invoke(IPC.TABS_GET_STATE),
  onTabsState: (callback) => {
    const listener = (_event, state) => callback(state)
    ipcRenderer.on(IPC.TABS_STATE, listener)
    return () => ipcRenderer.removeListener(IPC.TABS_STATE, listener)
  },

  // Active tab navigation commands (renderer -> main)
  navigate: (url) => ipcRenderer.send(IPC.NAV_GO, url),
  goBack: () => ipcRenderer.send(IPC.NAV_BACK),
  goForward: () => ipcRenderer.send(IPC.NAV_FORWARD),
  reload: () => ipcRenderer.send(IPC.NAV_RELOAD),
  stop: () => ipcRenderer.send(IPC.NAV_STOP),
  onFocusAddressBar: (callback) => {
    const listener = () => callback()
    ipcRenderer.on(IPC.ADDRESS_BAR_FOCUS, listener)
    return () => ipcRenderer.removeListener(IPC.ADDRESS_BAR_FOCUS, listener)
  },

  // History
  historySearch: (query, limit) => ipcRenderer.invoke(IPC.HISTORY_SEARCH, query, limit),
  historyDelete: (id) => ipcRenderer.invoke(IPC.HISTORY_DELETE, id),
  historyClear: () => ipcRenderer.invoke(IPC.HISTORY_CLEAR),

  // Bookmarks
  bookmarksList: () => ipcRenderer.invoke(IPC.BOOKMARKS_LIST),
  bookmarksToggle: (url, title, favicon) =>
    ipcRenderer.invoke(IPC.BOOKMARKS_TOGGLE, url, title, favicon),
  bookmarksIsBookmarked: (url) => ipcRenderer.invoke(IPC.BOOKMARKS_IS_BOOKMARKED, url),
  bookmarksDelete: (id) => ipcRenderer.invoke(IPC.BOOKMARKS_DELETE, id),
  onBookmarksChanged: (callback) => {
    const listener = (_event, bookmarks) => callback(bookmarks)
    ipcRenderer.on(IPC.BOOKMARKS_CHANGED, listener)
    return () => ipcRenderer.removeListener(IPC.BOOKMARKS_CHANGED, listener)
  },

  // Settings
  settingsGet: () => ipcRenderer.invoke(IPC.SETTINGS_GET),
  settingsSet: (partial) => ipcRenderer.invoke(IPC.SETTINGS_SET, partial),
  onSettingsChanged: (callback) => {
    const listener = (_event, settings) => callback(settings)
    ipcRenderer.on(IPC.SETTINGS_CHANGED, listener)
    return () => ipcRenderer.removeListener(IPC.SETTINGS_CHANGED, listener)
  },

  // Downloads
  downloadsList: () => ipcRenderer.invoke(IPC.DOWNLOADS_LIST),
  downloadsCancel: (id) => ipcRenderer.invoke(IPC.DOWNLOADS_CANCEL, id),
  downloadsOpen: (id) => ipcRenderer.invoke(IPC.DOWNLOADS_OPEN, id),
  downloadsShowInFolder: (id) => ipcRenderer.invoke(IPC.DOWNLOADS_SHOW_IN_FOLDER, id),
  downloadsRemove: (id) => ipcRenderer.invoke(IPC.DOWNLOADS_REMOVE, id),
  onDownloadsChanged: (callback) => {
    const listener = (_event, downloads) => callback(downloads)
    ipcRenderer.on(IPC.DOWNLOADS_CHANGED, listener)
    return () => ipcRenderer.removeListener(IPC.DOWNLOADS_CHANGED, listener)
  },
  onToggleDownloadsPanel: (callback) => {
    const listener = () => callback()
    ipcRenderer.on(IPC.DOWNLOADS_TOGGLE_PANEL, listener)
    return () => ipcRenderer.removeListener(IPC.DOWNLOADS_TOGGLE_PANEL, listener)
  },

  // AI sidebar & Groq chat (key never leaves main)
  onToggleAiSidebar: (callback) => {
    const listener = () => callback()
    ipcRenderer.on(IPC.AI_TOGGLE_SIDEBAR, listener)
    return () => ipcRenderer.removeListener(IPC.AI_TOGGLE_SIDEBAR, listener)
  },
  aiKeyStatus: () => ipcRenderer.invoke(IPC.AI_KEY_STATUS),
  aiKeySet: (key) => ipcRenderer.invoke(IPC.AI_KEY_SET, key),
  aiKeyRemove: () => ipcRenderer.invoke(IPC.AI_KEY_REMOVE),
  aiChat: (payload) => ipcRenderer.invoke(IPC.AI_CHAT, payload),
  aiCancel: (requestId) => ipcRenderer.invoke(IPC.AI_CANCEL, requestId),
  onAiChunk: (callback) => {
    const listener = (_event, data) => callback(data)
    ipcRenderer.on(IPC.AI_CHUNK, listener)
    return () => ipcRenderer.removeListener(IPC.AI_CHUNK, listener)
  },
  onAiDone: (callback) => {
    const listener = (_event, data) => callback(data)
    ipcRenderer.on(IPC.AI_DONE, listener)
    return () => ipcRenderer.removeListener(IPC.AI_DONE, listener)
  },
  onAiError: (callback) => {
    const listener = (_event, data) => callback(data)
    ipcRenderer.on(IPC.AI_ERROR, listener)
    return () => ipcRenderer.removeListener(IPC.AI_ERROR, listener)
  },

  // New tab page state
  newTabGet: () => ipcRenderer.invoke(IPC.NEWTAB_GET),
  newTabSet: (partial) => ipcRenderer.invoke(IPC.NEWTAB_SET, partial),
  onNewTabChanged: (callback) => {
    const listener = (_event, state) => callback(state)
    ipcRenderer.on(IPC.NEWTAB_CHANGED, listener)
    return () => ipcRenderer.removeListener(IPC.NEWTAB_CHANGED, listener)
  },

  // Auto-update
  updateGetState: () => ipcRenderer.invoke(IPC.UPDATE_GET_STATE),
  updateCheck: () => ipcRenderer.invoke(IPC.UPDATE_CHECK),
  updateInstall: () => ipcRenderer.invoke(IPC.UPDATE_INSTALL),
  onUpdateState: (callback) => {
    const listener = (_event, state) => callback(state)
    ipcRenderer.on(IPC.UPDATE_STATE, listener)
    return () => ipcRenderer.removeListener(IPC.UPDATE_STATE, listener)
  }
})
