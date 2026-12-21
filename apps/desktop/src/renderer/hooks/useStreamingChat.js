import { useCallback } from 'react'
import { useBrowserStore, selectChatForTab } from '../store/useBrowserStore.js'

function createId() {
  return crypto.randomUUID()
}

// Exposes the active tab's streaming AI conversation and controls.
// IPC stream listeners live in App.jsx so switching tabs or closing the sidebar
// never drops or duplicates tokens.
export function useStreamingChat() {
  const activeTabId = useBrowserStore((state) => state.activeTabId)
  const chat = useBrowserStore(selectChatForTab(activeTabId))
  const startChatRequest = useBrowserStore((state) => state.startChatRequest)
  const clearTabChat = useBrowserStore((state) => state.clearTabChat)

  const dispatchRequest = useCallback(
    (mode, rawPrompt = '') => {
      if (activeTabId === null || chat.isStreaming) return false

      const prompt = mode === 'chat' ? rawPrompt.trim() : ''
      if (mode === 'chat' && !prompt) return false

      const requestId = createId()
      const userMessage = {
        id: createId(),
        role: 'user',
        content: mode === 'summarize' ? 'Summarize this page' : prompt
      }
      const assistantMessageId = createId()
      const history = chat.messages.map(({ role, content }) => ({ role, content }))

      startChatRequest(activeTabId, requestId, userMessage, assistantMessageId)
      window.api.aiChat({
        requestId,
        tabId: activeTabId,
        mode,
        prompt,
        history
      })
      return true
    },
    [activeTabId, chat.isStreaming, chat.messages, startChatRequest]
  )

  const summarize = useCallback(() => dispatchRequest('summarize'), [dispatchRequest])

  const sendMessage = useCallback(
    (text) => dispatchRequest('chat', text),
    [dispatchRequest]
  )

  const stop = useCallback(() => {
    if (chat.activeRequestId) {
      window.api.aiCancel(chat.activeRequestId)
    }
  }, [chat.activeRequestId])

  const clearChat = useCallback(() => {
    if (activeTabId === null) return
    if (chat.activeRequestId) {
      window.api.aiCancel(chat.activeRequestId)
    }
    clearTabChat(activeTabId)
  }, [activeTabId, chat.activeRequestId, clearTabChat])

  return {
    messages: chat.messages,
    isStreaming: chat.isStreaming,
    error: chat.error,
    summarize,
    sendMessage,
    stop,
    clearChat
  }
}
