import { create } from 'zustand'
import { DEFAULT_URL } from '../lib/url.js'
import { DEFAULT_PALETTE, DEFAULT_ACCENT } from '../lib/themes.js'

const DEFAULT_SETTINGS = {
  searchEngine: 'duckduckgo',
  homepage: DEFAULT_URL,
  theme: 'system',
  palette: DEFAULT_PALETTE,
  accent: DEFAULT_ACCENT,
  askBeforeDownload: false,
  autoCheckUpdates: true
}

const DEFAULT_UPDATE_STATE = {
  status: 'idle',
  version: '',
  percent: 0,
  message: ''
}

const DEFAULT_NEWTAB = {
  displayName: '',
  focusText: '',
  tasks: [],
  quickLinks: [],
  showClock: true,
  showFocus: true,
  showTasks: true,
  showQuickLinks: true,
  showBookmarks: true
}

const EMPTY_CHAT = Object.freeze({
  messages: [],
  isStreaming: false,
  activeRequestId: null,
  error: ''
})

// Holds state pushed from the main process via IPC and UI-only state (overlays, per-tab chats).
export const useBrowserStore = create((set) => ({
  // Tabs slice
  tabs: [],
  activeTabId: null,
  setTabsState: ({ tabs, activeTabId }) =>
    set((state) => {
      const openIds = new Set(tabs.map((tab) => String(tab.id)))
      let nextChats = state.chatsByTab
      for (const key of Object.keys(state.chatsByTab)) {
        if (!openIds.has(key)) {
          if (nextChats === state.chatsByTab) {
            nextChats = { ...state.chatsByTab }
          }
          delete nextChats[key]
        }
      }
      return { tabs, activeTabId, chatsByTab: nextChats }
    }),

  // Bookmarks slice
  bookmarks: [],
  showBookmarksBar: true,
  setBookmarks: (bookmarks) => set({ bookmarks }),
  toggleBookmarksBar: () => set((state) => ({ showBookmarksBar: !state.showBookmarksBar })),

  // Settings slice
  settings: DEFAULT_SETTINGS,
  setSettings: (settings) => set({ settings }),

  // Auto-update slice
  updateState: DEFAULT_UPDATE_STATE,
  setUpdateState: (updateState) => set({ updateState }),

  // New tab slice
  newTab: DEFAULT_NEWTAB,
  setNewTab: (newTab) => set({ newTab }),

  // Downloads slice
  downloads: [],
  isDownloadsOpen: false,
  setDownloads: (downloads) => set({ downloads }),
  setDownloadsOpen: (isDownloadsOpen) => set({ isDownloadsOpen }),
  toggleDownloadsOpen: () => set((state) => ({ isDownloadsOpen: !state.isDownloadsOpen })),

  // Overlay tracking (hides native WebContentsView while any popup/menu/panel is open)
  openOverlayIds: [],
  setOverlayOpen: (id, isOpen) =>
    set((state) => {
      const exists = state.openOverlayIds.includes(id)
      if (isOpen && !exists) {
        return { openOverlayIds: [...state.openOverlayIds, id] }
      }
      if (!isOpen && exists) {
        return { openOverlayIds: state.openOverlayIds.filter((item) => item !== id) }
      }
      return state
    }),

  // AI sidebar slice (conversations kept strictly per tab in memory)
  isAiSidebarOpen: false,
  chatsByTab: {},
  toggleAiSidebar: () => set((state) => ({ isAiSidebarOpen: !state.isAiSidebarOpen })),
  setAiSidebarOpen: (isAiSidebarOpen) => set({ isAiSidebarOpen }),

  startChatRequest: (tabId, requestId, userMessage, assistantMessageId) =>
    set((state) => {
      const existing = state.chatsByTab[tabId] ?? EMPTY_CHAT
      return {
        chatsByTab: {
          ...state.chatsByTab,
          [tabId]: {
            messages: [
              ...existing.messages,
              userMessage,
              { id: assistantMessageId, role: 'assistant', content: '', truncated: false }
            ],
            isStreaming: true,
            activeRequestId: requestId,
            error: ''
          }
        }
      }
    }),

  appendChatChunk: (tabId, requestId, chunk) =>
    set((state) => {
      const chat = state.chatsByTab[tabId]
      if (!chat || chat.activeRequestId !== requestId || chat.messages.length === 0) {
        return state
      }
      const messages = [...chat.messages]
      const last = messages[messages.length - 1]
      if (last.role !== 'assistant') return state
      messages[messages.length - 1] = { ...last, content: last.content + chunk }
      return {
        chatsByTab: {
          ...state.chatsByTab,
          [tabId]: { ...chat, messages }
        }
      }
    }),

  finishChatRequest: (tabId, requestId, { truncated = false, cancelled = false } = {}) =>
    set((state) => {
      const chat = state.chatsByTab[tabId]
      if (!chat || chat.activeRequestId !== requestId) return state
      const messages = [...chat.messages]
      const last = messages[messages.length - 1]
      if (last?.role === 'assistant') {
        if (cancelled && !last.content.trim()) {
          messages.pop()
        } else if (truncated) {
          messages[messages.length - 1] = { ...last, truncated: true }
        }
      }
      return {
        chatsByTab: {
          ...state.chatsByTab,
          [tabId]: {
            ...chat,
            messages,
            isStreaming: false,
            activeRequestId: null
          }
        }
      }
    }),

  failChatRequest: (tabId, requestId, errorMessage) =>
    set((state) => {
      const chat = state.chatsByTab[tabId]
      if (!chat || chat.activeRequestId !== requestId) return state
      const messages = [...chat.messages]
      const last = messages[messages.length - 1]
      // Drop the empty placeholder assistant bubble so the error banner stands cleanly.
      if (last?.role === 'assistant' && !last.content.trim()) {
        messages.pop()
      }
      return {
        chatsByTab: {
          ...state.chatsByTab,
          [tabId]: {
            ...chat,
            messages,
            isStreaming: false,
            activeRequestId: null,
            error: errorMessage
          }
        }
      }
    }),

  clearTabChat: (tabId) =>
    set((state) => {
      if (!state.chatsByTab[tabId]) return state
      const nextChats = { ...state.chatsByTab }
      delete nextChats[tabId]
      return { chatsByTab: nextChats }
    })
}))

export function selectActiveTab(state) {
  return state.tabs.find((tab) => tab.id === state.activeTabId) ?? null
}

export function selectChatForTab(tabId) {
  return (state) => (tabId !== null ? state.chatsByTab[tabId] ?? EMPTY_CHAT : EMPTY_CHAT)
}
