// Plain JS URL helpers with no Electron or React imports so main and renderer can share them.
export const DEFAULT_URL = 'https://duckduckgo.com'
export const NEW_TAB_URL = 'backspace://newtab'
export const HISTORY_URL = 'backspace://history'
export const SETTINGS_URL = 'backspace://settings'

export const SEARCH_ENGINES = {
  duckduckgo: { label: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=' },
  google: { label: 'Google', url: 'https://www.google.com/search?q=' },
  bing: { label: 'Bing', url: 'https://www.bing.com/search?q=' }
}

const DEFAULT_START_ORIGIN = new URL(DEFAULT_URL).origin

export function isInternalUrl(url) {
  return url === NEW_TAB_URL || url === HISTORY_URL || url === SETTINGS_URL
}

export function isHttpUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return false
  try {
    const parsed = new URL(rawUrl)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export function isStartPageUrl(rawUrl, homepage = DEFAULT_URL) {
  if (typeof rawUrl !== 'string') return false
  try {
    const parsed = new URL(rawUrl)
    const homeOrigin = isHttpUrl(homepage) ? new URL(homepage).origin : DEFAULT_START_ORIGIN
    const isBareRoot =
      (parsed.pathname === '/' || parsed.pathname === '') &&
      parsed.search === '' &&
      parsed.hash === ''
    return (parsed.origin === homeOrigin || parsed.origin === DEFAULT_START_ORIGIN) && isBareRoot
  } catch {
    return false
  }
}

export function getSearchUrl(query, searchEngine = 'duckduckgo') {
  const engine = SEARCH_ENGINES[searchEngine] ?? SEARCH_ENGINES.duckduckgo
  return `${engine.url}${encodeURIComponent(query)}`
}

export function resolveAddressInput(raw, searchEngine = 'duckduckgo') {
  const input = raw.trim()
  if (!input) return null

  const lower = input.toLowerCase()
  if (lower === NEW_TAB_URL) return NEW_TAB_URL
  if (lower === HISTORY_URL) return HISTORY_URL
  if (lower === SETTINGS_URL) return SETTINGS_URL

  const hasHttpScheme = /^https?:\/\//i.test(input)
  const looksLikeUrl = hasHttpScheme || (!/\s/.test(input) && input.includes('.'))

  if (looksLikeUrl) {
    const candidate = hasHttpScheme ? input : `https://${input}`
    try {
      return new URL(candidate).toString()
    } catch {
      // Malformed URL-like input (e.g. bare "https://") falls back to search.
    }
  }

  return getSearchUrl(input, searchEngine)
}
