import { GROQ_API_URL, GROQ_MODEL, MAX_COMPLETION_TOKENS, REQUEST_TIMEOUT_MS } from './config.js'

export class AiRequestError extends Error {
  constructor(message, code = 'API_ERROR') {
    super(message)
    this.name = 'AiRequestError'
    this.code = code
  }
}

function mapHttpError(status) {
  if (status === 401 || status === 403) {
    return new AiRequestError(
      'Your Groq API key was rejected. Check or replace it in Settings → AI.',
      'AUTH_ERROR'
    )
  }
  if (status === 429) {
    return new AiRequestError(
      'Groq rate limit reached. Please wait a moment and try again.',
      'RATE_LIMIT'
    )
  }
  return new AiRequestError(
    `Groq returned an error (HTTP ${status}). Please try again.`,
    'API_ERROR'
  )
}

export async function streamGroqChat({ apiKey, messages, signal, onChunk, fetchImpl = fetch }) {
  if (!apiKey) {
    throw new AiRequestError(
      'No Groq API key configured. Add one in Settings → AI (or set GROQ_API_KEY).',
      'MISSING_KEY'
    )
  }

  const controller = new AbortController()
  let timedOut = false
  const timeoutId = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, REQUEST_TIMEOUT_MS)

  const onExternalAbort = () => controller.abort()
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeoutId)
      return { cancelled: true }
    }
    signal.addEventListener('abort', onExternalAbort, { once: true })
  }

  try {
    let response
    try {
      response = await fetchImpl(GROQ_API_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: GROQ_MODEL,
          messages,
          stream: true,
          max_completion_tokens: MAX_COMPLETION_TOKENS
        }),
        signal: controller.signal
      })
    } catch (error) {
      if (controller.signal.aborted) {
        if (timedOut) {
          throw new AiRequestError('The AI request timed out. Please try again.', 'TIMEOUT')
        }
        return { cancelled: true }
      }
      throw new AiRequestError(
        'Network error while contacting Groq. Check your connection and try again.',
        'NETWORK_ERROR'
      )
    }

    if (!response.ok) {
      throw mapHttpError(response.status)
    }

    if (!response.body) {
      throw new AiRequestError('Groq returned an empty response stream.', 'API_ERROR')
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    const processLine = (rawLine) => {
      const line = rawLine.trim()
      if (!line || !line.startsWith('data:')) return false

      const data = line.slice(5).trim()
      if (data === '[DONE]') return true

      try {
        const parsed = JSON.parse(data)
        const delta = parsed?.choices?.[0]?.delta?.content
        if (typeof delta === 'string' && delta.length > 0) {
          onChunk(delta)
        }
      } catch {
        // Ignore malformed keep-alive or partial SSE payloads.
      }
      return false
    }

    while (true) {
      const { value, done } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const rawLine of lines) {
        if (processLine(rawLine)) {
          return { cancelled: false }
        }
      }
    }

    buffer += decoder.decode()
    if (buffer.trim()) {
      processLine(buffer)
    }

    return { cancelled: false }
  } catch (error) {
    if (error instanceof AiRequestError) {
      throw error
    }
    if (controller.signal.aborted) {
      if (timedOut) {
        throw new AiRequestError('The AI request timed out. Please try again.', 'TIMEOUT')
      }
      return { cancelled: true }
    }
    throw new AiRequestError(
      'Network error while streaming from Groq. Please try again.',
      'NETWORK_ERROR'
    )
  } finally {
    clearTimeout(timeoutId)
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort)
    }
  }
}
