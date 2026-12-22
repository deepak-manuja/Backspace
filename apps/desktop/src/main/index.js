import { app, BrowserWindow, Menu, ipcMain, nativeTheme } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import { BRAND } from '../renderer/lib/brand.js'
import { getTitleBarColors } from '../renderer/lib/themes.js'
import { isHttpUrl, isInternalUrl } from '../renderer/lib/url.js'
import { IPC } from '../renderer/lib/ipc-channels.js'
import { TabManager } from './tab-manager.js'
import { registerShortcuts, runShortcutAction } from './shortcuts.js'
import { loadSettings, getSettings, updateSettings } from './settings.js'
import { loadNewTabState, getNewTabState, updateNewTabState } from './newtab-store.js'
import { DownloadManager } from './downloads.js'
import { AiService } from './ai/service.js'
import { getKeyStatus, saveApiKey, removeApiKey } from './ai/keys.js'
import { initCrashHandlers, writeLog } from './logger.js'
import { loadWindowState, trackWindowState } from './window-state.js'
import {
  initUpdater,
  checkForUpdates,
  quitAndInstall,
  getUpdateState,
  disposeUpdater
} from './updater.js'
import { openDatabase, getDatabase, closeDatabase } from './db/index.js'
import {
  recordVisit,
  updateHistoryTitle,
  searchHistory,
  deleteHistoryItem,
  clearHistory
} from './db/history.js'
import {
  listBookmarks,
  isBookmarked,
  toggleBookmark,
  deleteBookmark
} from './db/bookmarks.js'

let mainWindow = null
let tabManager = null
let downloadManager = null
let aiService = null

function isFromMainWindow(event) {
  return Boolean(
    mainWindow &&
      !mainWindow.isDestroyed() &&
      !mainWindow.webContents.isDestroyed() &&
      event.sender === mainWindow.webContents
  )
}

const TITLEBAR_HEIGHT = 42

function getTitleBarOverlayOptions() {
  const { palette } = getSettings()
  const isIncognito = Boolean(tabManager?.getActiveTab()?.incognito)
  const { color, symbolColor } = getTitleBarColors(
    palette,
    nativeTheme.shouldUseDarkColors,
    isIncognito
  )
  return { color, symbolColor, height: TITLEBAR_HEIGHT }
}

function syncTitleBarOverlay() {
  if (process.platform === 'darwin') return
  if (!mainWindow || mainWindow.isDestroyed()) return
  mainWindow.setTitleBarOverlay(getTitleBarOverlayOptions())
}

function sendToMainWindow(channel, payload) {
  if (!mainWindow || mainWindow.isDestroyed() || mainWindow.webContents.isDestroyed()) {
    return
  }
  mainWindow.webContents.send(channel, payload)
}

function isSafeFaviconUrl(value) {
  if (typeof value !== 'string') return false
  if (value === '') return true
  return isHttpUrl(value) || value.startsWith('data:image/')
}

function isPositiveInteger(value) {
  return Number.isInteger(value) && value > 0
}

function emitBookmarksChanged() {
  sendToMainWindow(IPC.BOOKMARKS_CHANGED, listBookmarks(getDatabase()))
}

function performToggleBookmark(url, title, favicon) {
  const safeTitle = typeof title === 'string' ? title.trim() : ''
  const safeFavicon = isSafeFaviconUrl(favicon) ? favicon.trim() : ''
  const result = toggleBookmark(getDatabase(), {
    url,
    title: safeTitle,
    favicon: safeFavicon
  })
  emitBookmarksChanged()
  return result
}

function registerIpcHandlers() {
  ipcMain.on(IPC.VIEW_SET_BOUNDS, (event, rawBounds) => {
    if (!isFromMainWindow(event) || !tabManager) return
    tabManager.setBounds(rawBounds)
  })

  ipcMain.on(IPC.VIEW_SET_OVERLAY_OPEN, (event, isOpen) => {
    if (!isFromMainWindow(event) || !tabManager) return
    if (typeof isOpen !== 'boolean') return
    tabManager.setOverlayOpen(isOpen)
  })

  ipcMain.on(IPC.SHORTCUT_RUN_ACTION, (event, action) => {
    if (!isFromMainWindow(event) || !tabManager) return
    if (typeof action !== 'string') return
    runShortcutAction(action, tabManager)
  })

  ipcMain.on(IPC.TABS_CREATE, (event, rawUrl, options) => {
    if (!isFromMainWindow(event) || !tabManager) return
    if (rawUrl !== undefined && !isHttpUrl(rawUrl) && !isInternalUrl(rawUrl)) return
    const incognito =
      options && typeof options === 'object' && options.incognito === true
    tabManager.createTab(rawUrl, { incognito })
  })

  ipcMain.on(IPC.TABS_CLOSE, (event, tabId) => {
    if (!isFromMainWindow(event) || !tabManager) return
    if (!Number.isInteger(tabId)) return
    tabManager.closeTab(tabId)
  })

  ipcMain.on(IPC.TABS_SWITCH, (event, tabId) => {
    if (!isFromMainWindow(event) || !tabManager) return
    if (!Number.isInteger(tabId)) return
    tabManager.switchTab(tabId)
  })

  ipcMain.handle(IPC.TABS_GET_STATE, (event) => {
    if (!isFromMainWindow(event) || !tabManager) return null
    return tabManager.getState()
  })

  ipcMain.on(IPC.NAV_GO, (event, rawUrl) => {
    if (!isFromMainWindow(event) || !tabManager) return
    tabManager.navigate(rawUrl)
  })

  ipcMain.on(IPC.NAV_BACK, (event) => {
    if (!isFromMainWindow(event) || !tabManager) return
    tabManager.goBack()
  })

  ipcMain.on(IPC.NAV_FORWARD, (event) => {
    if (!isFromMainWindow(event) || !tabManager) return
    tabManager.goForward()
  })

  ipcMain.on(IPC.NAV_RELOAD, (event) => {
    if (!isFromMainWindow(event) || !tabManager) return
    tabManager.reload()
  })

  ipcMain.on(IPC.NAV_STOP, (event) => {
    if (!isFromMainWindow(event) || !tabManager) return
    tabManager.stop()
  })

  ipcMain.handle(IPC.HISTORY_SEARCH, (event, query, limit) => {
    if (!isFromMainWindow(event)) return []
    if (query !== undefined && typeof query !== 'string') return []
    if (limit !== undefined && !isPositiveInteger(limit)) return []
    return searchHistory(getDatabase(), query ?? '', limit)
  })

  ipcMain.handle(IPC.HISTORY_DELETE, (event, id) => {
    if (!isFromMainWindow(event)) return { deleted: false }
    if (!isPositiveInteger(id)) return { deleted: false }
    return deleteHistoryItem(getDatabase(), id)
  })

  ipcMain.handle(IPC.HISTORY_CLEAR, (event) => {
    if (!isFromMainWindow(event)) return { deletedCount: 0 }
    return clearHistory(getDatabase())
  })

  ipcMain.handle(IPC.BOOKMARKS_LIST, (event) => {
    if (!isFromMainWindow(event)) return []
    return listBookmarks(getDatabase())
  })

  ipcMain.handle(IPC.BOOKMARKS_IS_BOOKMARKED, (event, url) => {
    if (!isFromMainWindow(event)) return false
    if (typeof url !== 'string' || !isHttpUrl(url)) return false
    return isBookmarked(getDatabase(), url)
  })

  ipcMain.handle(IPC.BOOKMARKS_TOGGLE, (event, url, title, favicon) => {
    if (!isFromMainWindow(event)) return { bookmarked: false, bookmark: null }
    if (typeof url !== 'string' || !isHttpUrl(url)) {
      return { bookmarked: false, bookmark: null }
    }
    return performToggleBookmark(url, title, favicon)
  })

  ipcMain.handle(IPC.BOOKMARKS_DELETE, (event, id) => {
    if (!isFromMainWindow(event)) return { deleted: false }
    if (!isPositiveInteger(id)) return { deleted: false }
    const result = deleteBookmark(getDatabase(), id)
    if (result.deleted) {
      emitBookmarksChanged()
    }
    return result
  })

  ipcMain.handle(IPC.SETTINGS_GET, (event) => {
    if (!isFromMainWindow(event)) return null
    return getSettings()
  })

  ipcMain.handle(IPC.SETTINGS_SET, (event, partial) => {
    if (!isFromMainWindow(event)) return getSettings()
    if (!partial || typeof partial !== 'object' || Array.isArray(partial)) {
      return getSettings()
    }
    const updated = updateSettings(partial)
    syncTitleBarOverlay()
    sendToMainWindow(IPC.SETTINGS_CHANGED, updated)
    return updated
  })

  ipcMain.handle(IPC.DOWNLOADS_LIST, (event) => {
    if (!isFromMainWindow(event) || !downloadManager) return []
    return downloadManager.list()
  })

  ipcMain.handle(IPC.DOWNLOADS_CANCEL, (event, id) => {
    if (!isFromMainWindow(event) || !downloadManager) return { cancelled: false }
    if (!isPositiveInteger(id)) return { cancelled: false }
    return downloadManager.cancel(id)
  })

  ipcMain.handle(IPC.DOWNLOADS_OPEN, (event, id) => {
    if (!isFromMainWindow(event) || !downloadManager) {
      return { opened: false, error: 'Downloads unavailable.' }
    }
    if (!isPositiveInteger(id)) {
      return { opened: false, error: 'Invalid download id.' }
    }
    return downloadManager.openFile(id)
  })

  ipcMain.handle(IPC.DOWNLOADS_SHOW_IN_FOLDER, (event, id) => {
    if (!isFromMainWindow(event) || !downloadManager) return { shown: false }
    if (!isPositiveInteger(id)) return { shown: false }
    return downloadManager.showInFolder(id)
  })

  ipcMain.handle(IPC.DOWNLOADS_REMOVE, (event, id) => {
    if (!isFromMainWindow(event) || !downloadManager) return { removed: false }
    if (!isPositiveInteger(id)) return { removed: false }
    return downloadManager.remove(id)
  })

  ipcMain.handle(IPC.AI_KEY_STATUS, (event) => {
    if (!isFromMainWindow(event)) return { hasKey: false, source: 'none', encryptionAvailable: false }
    return getKeyStatus()
  })

  ipcMain.handle(IPC.AI_KEY_SET, (event, rawKey) => {
    if (!isFromMainWindow(event)) {
      return { ok: false, error: 'Unauthorized request.', status: getKeyStatus() }
    }
    return saveApiKey(rawKey)
  })

  ipcMain.handle(IPC.AI_KEY_REMOVE, (event) => {
    if (!isFromMainWindow(event)) {
      return { ok: false, error: 'Unauthorized request.', status: getKeyStatus() }
    }
    return removeApiKey()
  })

  ipcMain.handle(IPC.AI_CHAT, (event, payload) => {
    if (!isFromMainWindow(event) || !aiService) {
      return { started: false, error: 'AI service unavailable.' }
    }
    return aiService.startChat(payload)
  })

  ipcMain.handle(IPC.AI_CANCEL, (event, requestId) => {
    if (!isFromMainWindow(event) || !aiService) return { cancelled: false }
    if (typeof requestId !== 'string' || !requestId) return { cancelled: false }
    return aiService.cancel(requestId)
  })

  ipcMain.handle(IPC.NEWTAB_GET, (event) => {
    if (!isFromMainWindow(event)) return null
    return getNewTabState()
  })

  ipcMain.handle(IPC.NEWTAB_SET, (event, partial) => {
    if (!isFromMainWindow(event)) return getNewTabState()
    if (!partial || typeof partial !== 'object' || Array.isArray(partial)) {
      return getNewTabState()
    }
    const updated = updateNewTabState(partial)
    sendToMainWindow(IPC.NEWTAB_CHANGED, updated)
    return updated
  })

  ipcMain.handle(IPC.UPDATE_GET_STATE, (event) => {
    if (!isFromMainWindow(event)) return null
    return getUpdateState()
  })

  ipcMain.handle(IPC.UPDATE_CHECK, (event) => {
    if (!isFromMainWindow(event)) return getUpdateState()
    return checkForUpdates({ manual: true })
  })

  ipcMain.handle(IPC.UPDATE_INSTALL, (event) => {
    if (!isFromMainWindow(event)) return { started: false }
    return quitAndInstall()
  })
}

function getAppIconPath() {
  const iconPath = path.join(__dirname, '../../build/icon.ico')
  return fs.existsSync(iconPath) ? iconPath : undefined
}

function createMainWindow() {
  const savedWindowState = loadWindowState()
  const iconPath = getAppIconPath()

  mainWindow = new BrowserWindow({
    width: savedWindowState.width,
    height: savedWindowState.height,
    ...(savedWindowState.x !== undefined ? { x: savedWindowState.x } : {}),
    ...(savedWindowState.y !== undefined ? { y: savedWindowState.y } : {}),
    // Keep the window hidden until the first frame is ready so there is no white flash.
    show: false,
    title: BRAND.name,
    ...(iconPath ? { icon: iconPath } : {}),
    autoHideMenuBar: true,
    titleBarStyle: 'hidden',
    ...(process.platform !== 'darwin' ? { titleBarOverlay: getTitleBarOverlayOptions() } : {}),
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: !app.isPackaged
    }
  })

  if (app.isPackaged) {
    mainWindow.webContents.on('devtools-opened', () => {
      mainWindow.webContents.closeDevTools()
    })
  }

  trackWindowState(mainWindow, savedWindowState)
  if (savedWindowState.isMaximized) {
    mainWindow.maximize()
  }

  // Prevent the chrome document's empty <title> from overwriting the title managed by main.
  mainWindow.on('page-title-updated', (event) => {
    event.preventDefault()
  })

  tabManager = new TabManager(mainWindow, {
    onHistoryVisit: (url, title) => {
      recordVisit(getDatabase(), url, title, getSettings().homepage)
    },
    onHistoryTitle: (url, title) => {
      updateHistoryTitle(getDatabase(), url, title, getSettings().homepage)
    },
    onToggleBookmark: ({ url, title, favicon }) => {
      performToggleBookmark(url, title, favicon)
    },
    onFocusAddressBar: () => {
      sendToMainWindow(IPC.ADDRESS_BAR_FOCUS)
    },
    onToggleDownloads: () => {
      sendToMainWindow(IPC.DOWNLOADS_TOGGLE_PANEL)
    },
    onToggleAiSidebar: () => {
      sendToMainWindow(IPC.AI_TOGGLE_SIDEBAR)
    },
    onTabClosed: (tabId) => {
      aiService?.cancelForTab(tabId)
    },
    onIncognitoSession: (incognitoSession) => {
      downloadManager?.attach(incognitoSession)
    },
    onActiveTabChanged: () => {
      syncTitleBarOverlay()
    },
    getHomepage: () => getSettings().homepage
  })
  registerShortcuts(mainWindow.webContents, tabManager)

  for (const eventName of ['resize', 'maximize', 'unmaximize', 'restore']) {
    mainWindow.on(eventName, () => {
      tabManager?.syncBoundsToWindow()
    })
  }

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.on('closed', () => {
    aiService?.cancelAll()
    tabManager?.destroyAll()
    tabManager = null
    mainWindow = null
  })

  // electron-vite sets ELECTRON_RENDERER_URL during dev for hot reload.
  if (!app.isPackaged && process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }

  tabManager.createTab()
}

initCrashHandlers()

const gotSingleInstanceLock = app.requestSingleInstanceLock()
if (!gotSingleInstanceLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return
    if (mainWindow.isMinimized()) {
      mainWindow.restore()
    }
    mainWindow.show()
    mainWindow.focus()
  })

  app.whenReady().then(() => {
    // Disable the default Electron menu in production builds; keep it available in dev (Alt).
    if (app.isPackaged && process.platform !== 'darwin') {
      Menu.setApplicationMenu(null)
    }
    writeLog(
      'INFO',
      `Starting ${BRAND.fullName} v${app.getVersion()} (Electron ${process.versions.electron}, ${process.platform}, packaged=${app.isPackaged})`
    )
    loadSettings()
    loadNewTabState()
    nativeTheme.on('updated', syncTitleBarOverlay)
    openDatabase()
    downloadManager = new DownloadManager({
      getSettings,
      onChange: (downloads) => {
        sendToMainWindow(IPC.DOWNLOADS_CHANGED, downloads)
      }
    })
    downloadManager.attach()
    aiService = new AiService({
      extractActivePageText: () =>
        tabManager
          ? tabManager.extractActivePageText()
          : Promise.resolve({ ok: false, reason: 'No active tab.' }),
      getActiveTabId: () => tabManager?.getActiveTab()?.id ?? null,
      sendChunk: (requestId, tabId, chunk) => {
        sendToMainWindow(IPC.AI_CHUNK, { requestId, tabId, chunk })
      },
      sendDone: (requestId, tabId, meta) => {
        sendToMainWindow(IPC.AI_DONE, { requestId, tabId, ...meta })
      },
      sendError: (requestId, tabId, message) => {
        sendToMainWindow(IPC.AI_ERROR, { requestId, tabId, message })
      }
    })
    registerIpcHandlers()
    createMainWindow()
    initUpdater({
      getSettings,
      onState: (state) => {
        sendToMainWindow(IPC.UPDATE_STATE, state)
      }
    })

    // macOS keeps apps running after closing all windows; recreate on dock click.
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow()
      }
    })
  })

  app.on('will-quit', () => {
    disposeUpdater()
    aiService?.cancelAll()
    aiService = null
    downloadManager?.detach()
    downloadManager = null
    closeDatabase()
  })

  app.on('window-all-closed', () => {
    // Match OS conventions: quit on Windows/Linux, stay open on macOS.
    if (process.platform !== 'darwin') {
      app.quit()
    }
  })
}
