import {
  SYSTEM_PROMPT,
  MAX_PAGE_TEXT_CHARS,
  MAX_USER_MESSAGE_CHARS,
  MAX_HISTORY_MESSAGES,
  MAX_HISTORY_MESSAGE_CHARS
} from './config.js'
import { getApiKey } from './keys.js'
import { streamGroqChat, AiRequestError } from './groq.js'

const SUMMARIZE_INSTRUCTION =
  'Summarize the webpage inside <page_content>. Provide a short summary paragraph followed by 3 to 5 concise bullet-point key points.'

function sanitizeUntrustedPageText(text) {
  return text.replace(/<\s*\/?\s*page_content\b[^>]*>/gi, '[page_content_tag]')
}

export function buildChatMessages({ page, mode, prompt, history }) {
  const safePageText = sanitizeUntrustedPageText(page.text)
  const truncationNote = page.truncated
    ? `\nNote: The page content above was truncated to ${MAX_PAGE_TEXT_CHARS.toLocaleString()} characters.`
    : ''

  const contextMessage = [
    `Page title: ${page.title || 'Untitled'}`,
    `Page URL: ${page.url}`,
    `<page_content truncated="${page.truncated ? 'true' : 'false'}">`,
    safePageText,
    '</page_content>',
    truncationNote
  ]
    .filter(Boolean)
    .join('\n')

  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: contextMessage }
  ]

  const safeHistory = Array.isArray(history) ? history.slice(-MAX_HISTORY_MESSAGES) : []
  for (const entry of safeHistory) {
    if (!entry || (entry.role !== 'user' && entry.role !== 'assistant')) continue
    if (typeof entry.content !== 'string') continue
    const trimmed = entry.content.trim()
    if (!trimmed) continue
    messages.push({
      role: entry.role,
      content: trimmed.slice(0, MAX_HISTORY_MESSAGE_CHARS)
    })
  }

  messages.push({
    role: 'user',
    content: mode === 'summarize' ? SUMMARIZE_INSTRUCTION : prompt
  })

  return messages
}

export class AiService {
  constructor({ extractActivePageText, getActiveTabId, sendChunk, sendDone, sendError }) {
    this.extractActivePageText = extractActivePageText
    this.getActiveTabId = getActiveTabId
    this.sendChunk = sendChunk
    this.sendDone = sendDone
    this.sendError = sendError
    this.activeControllers = new Map()
  }

  async startChat(payload) {
    if (!payload || typeof payload !== 'object') {
      return { started: false, error: 'Invalid AI request.' }
    }

    const { requestId, tabId, mode, prompt, history } = payload
    if (typeof requestId !== 'string' || !requestId || requestId.length > 100) {
      return { started: false, error: 'Invalid request ID.' }
    }
    if (!Number.isInteger(tabId) || tabId !== this.getActiveTabId()) {
      this.sendError(requestId, tabId, 'Only the active tab can be analyzed.')
      return { started: false }
    }
    if (mode !== 'summarize' && mode !== 'chat') {
      this.sendError(requestId, tabId, 'Invalid AI action.')
      return { started: false }
    }

    let cleanPrompt = ''
    if (mode === 'chat') {
      if (typeof prompt !== 'string') {
        this.sendError(requestId, tabId, 'Enter a question first.')
        return { started: false }
      }
      cleanPrompt = prompt.trim()
      if (!cleanPrompt) {
        this.sendError(requestId, tabId, 'Enter a question first.')
        return { started: false }
      }
      if (cleanPrompt.length > MAX_USER_MESSAGE_CHARS) {
        this.sendError(
          requestId,
          tabId,
          `Message is too long (maximum ${MAX_USER_MESSAGE_CHARS.toLocaleString()} characters).`
        )
        return { started: false }
      }
    }

    const apiKey = getApiKey()
    if (!apiKey) {
      this.sendError(
        requestId,
        tabId,
        'No Groq API key configured. Add one in Settings → AI (or set GROQ_API_KEY).'
      )
      return { started: false }
    }

    const page = await this.extractActivePageText()
    if (!page.ok) {
      this.sendError(requestId, tabId, page.reason)
      return { started: false }
    }

    const controller = new AbortController()
    this.activeControllers.set(requestId, { controller, tabId })

    const messages = buildChatMessages({
      page,
      mode,
      prompt: cleanPrompt,
      history
    })

    // Stream asynchronously so the IPC invoke returns immediately with started: true.
    ;(async () => {
      try {
        const result = await streamGroqChat({
          apiKey,
          messages,
          signal: controller.signal,
          onChunk: (chunk) => {
            this.sendChunk(requestId, tabId, chunk)
          }
        })
        this.sendDone(requestId, tabId, {
          cancelled: result.cancelled,
          truncated: page.truncated
        })
      } catch (error) {
        const message =
          error instanceof AiRequestError
            ? error.message
            : 'Unexpected error while generating a response.'
        this.sendError(requestId, tabId, message)
      } finally {
        this.activeControllers.delete(requestId)
      }
    })()

    return { started: true }
  }

  cancel(requestId) {
    const entry = this.activeControllers.get(requestId)
    if (!entry) return { cancelled: false }
    entry.controller.abort()
    return { cancelled: true }
  }

  cancelForTab(tabId) {
    for (const entry of this.activeControllers.values()) {
      if (entry.tabId === tabId) {
        entry.controller.abort()
      }
    }
  }

  cancelAll() {
    for (const entry of this.activeControllers.values()) {
      entry.controller.abort()
    }
    this.activeControllers.clear()
  }
}
