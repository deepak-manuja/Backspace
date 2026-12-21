import { useEffect, useRef, useState } from 'react'
import { useBrowserStore, selectActiveTab } from '../store/useBrowserStore.js'
import { useStreamingChat } from '../hooks/useStreamingChat.js'
import { isHttpUrl } from '../lib/url.js'
import SafeMarkdown from './SafeMarkdown.jsx'

export default function AiSidebar() {
  const activeTab = useBrowserStore(selectActiveTab)
  const setAiSidebarOpen = useBrowserStore((state) => state.setAiSidebarOpen)
  const { messages, isStreaming, error, summarize, sendMessage, stop, clearChat } =
    useStreamingChat()

  const [inputValue, setInputValue] = useState('')
  const scrollRef = useRef(null)

  const canReadPage = isHttpUrl(activeTab?.url ?? '')
  const activeHostname = (() => {
    if (!canReadPage) return ''
    try {
      return new URL(activeTab.url).hostname.replace(/^www\./, '')
    } catch {
      return ''
    }
  })()

  useEffect(() => {
    const el = scrollRef.current
    if (el) {
      el.scrollTop = el.scrollHeight
    }
  }, [messages, isStreaming, error])

  const handleSubmit = (event) => {
    event.preventDefault()
    if (isStreaming || !canReadPage) return
    if (sendMessage(inputValue)) {
      setInputValue('')
    }
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      handleSubmit(event)
    }
  }

  return (
    <aside
      aria-label="Backspace AI"
      className="flex h-full w-[360px] shrink-0 flex-col border-l border-line bg-chrome"
    >
      <div className="flex h-[44px] shrink-0 items-center justify-between border-b border-line px-3.5">
        <div className="flex min-w-0 items-center gap-2">
          <svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            className="h-4 w-4 shrink-0 text-accent"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M10 2.75 11.9 7.1 16.25 9l-4.35 1.9L10 15.25 8.1 10.9 3.75 9l4.35-1.9L10 2.75Z"
            />
          </svg>
          <h2 className="shrink-0 text-[13px] font-semibold text-ink">Backspace AI</h2>
          {activeHostname ? (
            <span className="truncate rounded-full bg-accent-soft px-2 py-0.5 text-[10.5px] font-medium text-accent">
              {activeHostname}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={clearChat}
            disabled={messages.length === 0 && !error}
            className="rounded px-2 py-1 text-[11.5px] text-ink-muted transition-colors hover:bg-hover hover:text-ink disabled:cursor-default disabled:opacity-35"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => setAiSidebarOpen(false)}
            aria-label="Close AI sidebar"
            title="Close (Ctrl+Shift+Y)"
            className="flex h-6 w-6 items-center justify-center rounded text-ink-muted transition-colors hover:bg-hover hover:text-ink"
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-3.5 w-3.5">
              <path strokeLinecap="round" d="M4.5 4.5l7 7m0-7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {!canReadPage ? (
          <p className="py-8 text-[12.5px] leading-relaxed text-ink-muted">
            Open an http:// or https:// page to summarize it or ask questions.
          </p>
        ) : messages.length === 0 && !error ? (
          <div className="flex h-full flex-col items-start justify-center pb-10">
            <p className="font-display text-[15px] font-medium tracking-tight text-ink">
              Ask about this page
            </p>
            <p className="mt-1 text-[12.5px] text-ink-secondary">
              Get a quick summary or ask follow-up questions about {activeHostname || 'the current tab'}.
            </p>
            <button
              type="button"
              onClick={summarize}
              disabled={isStreaming}
              className="mt-4 h-9 rounded-xl bg-accent px-4 text-xs font-medium text-accent-contrast shadow-sm transition-opacity hover:opacity-90 disabled:cursor-default disabled:opacity-40"
            >
              Summarize this page
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message) => (
              <div key={message.id} className={message.role === 'user' ? 'flex justify-end' : ''}>
                {message.role === 'user' ? (
                  <p className="max-w-[85%] rounded-2xl rounded-br-sm bg-accent px-3.5 py-2 text-[13px] leading-snug text-accent-contrast">
                    {message.content}
                  </p>
                ) : message.content ? (
                  <div className="rounded-2xl rounded-bl-sm border border-line bg-elevated px-3.5 py-2.5 text-[13px]">
                    <SafeMarkdown content={message.content} />
                    {message.truncated ? (
                      <p className="mt-2 text-[11px] text-ink-muted">
                        Page text truncated to 12,000 characters.
                      </p>
                    ) : null}
                  </div>
                ) : isStreaming ? (
                  <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-ink-muted" />
                ) : null}
              </div>
            ))}
          </div>
        )}

        {error ? (
          <p
            role="alert"
            className="mt-4 border-l-2 border-red-500 pl-3 text-[12.5px] leading-relaxed text-red-600 dark:text-red-400"
          >
            {error}
          </p>
        ) : null}
      </div>

      <form onSubmit={handleSubmit} className="shrink-0 border-t border-line p-3">
        {canReadPage && messages.length > 0 && !isStreaming ? (
          <button
            type="button"
            onClick={summarize}
            className="mb-2 text-[11.5px] text-ink-muted transition-colors hover:text-ink"
          >
            Summarize again
          </button>
        ) : null}
        <div className="flex items-end gap-2">
          <textarea
            rows={2}
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
            onKeyDown={handleKeyDown}
            disabled={!canReadPage}
            placeholder={canReadPage ? 'Ask a question…' : 'Unavailable on this page'}
            aria-label="Ask Backspace AI"
            className="max-h-28 min-h-[40px] flex-1 resize-none rounded-lg border border-line bg-field px-3 py-2 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-muted focus:border-ink disabled:opacity-45"
          />

          {isStreaming ? (
            <button
              type="button"
              onClick={stop}
              className="h-[40px] shrink-0 rounded-lg border border-line-strong bg-elevated px-3 text-xs font-medium text-ink transition-colors hover:bg-hover"
            >
              Stop
            </button>
          ) : (
            <button
              type="submit"
              disabled={!canReadPage || !inputValue.trim()}
              className="h-[40px] shrink-0 rounded-lg bg-accent px-3.5 text-xs font-medium text-accent-contrast transition-opacity hover:opacity-90 disabled:cursor-default disabled:opacity-35"
            >
              Send
            </button>
          )}
        </div>
      </form>
    </aside>
  )
}
