import { useEffect, useState } from 'react'
import { useSettings } from '../hooks/useSettings.js'
import { SEARCH_ENGINES, isHttpUrl } from '../lib/url.js'
import { PALETTES, ACCENTS } from '../lib/themes.js'
import { BRAND } from '../lib/brand.js'
import { version } from '../../../package.json'
import BackspaceLogo from './BackspaceLogo.jsx'

const THEME_OPTIONS = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' }
]

const SECTIONS = [
  { id: 'appearance', label: 'Appearance' },
  { id: 'general', label: 'General' },
  { id: 'ai', label: 'Backspace AI' },
  { id: 'about', label: 'About' }
]

export default function SettingsPage() {
  const { settings, updateSettings } = useSettings()
  const [section, setSection] = useState('appearance')
  const [homepageInput, setHomepageInput] = useState(settings.homepage)
  const [homepageError, setHomepageError] = useState('')
  const [homepageSaved, setHomepageSaved] = useState(false)
  const [apiKeyInput, setApiKeyInput] = useState('')
  const [keyStatus, setKeyStatus] = useState({
    hasKey: false,
    source: 'none',
    encryptionAvailable: true
  })
  const [keyError, setKeyError] = useState('')
  const [keyMessage, setKeyMessage] = useState('')

  useEffect(() => {
    setHomepageInput(settings.homepage)
    setHomepageError('')
  }, [settings.homepage])

  useEffect(() => {
    let active = true
    window.api.aiKeyStatus().then((status) => {
      if (active && status) {
        setKeyStatus(status)
      }
    })
    return () => {
      active = false
    }
  }, [])

  const handleHomepageSubmit = async (event) => {
    event.preventDefault()
    const trimmed = homepageInput.trim()
    if (!isHttpUrl(trimmed)) {
      setHomepageSaved(false)
      setHomepageError('Enter a valid http:// or https:// URL.')
      return
    }
    const normalized = new URL(trimmed).toString()
    setHomepageError('')
    await updateSettings({ homepage: normalized })
    setHomepageSaved(true)
    setTimeout(() => setHomepageSaved(false), 1500)
  }

  const handleSaveApiKey = async (event) => {
    event.preventDefault()
    setKeyError('')
    setKeyMessage('')
    const result = await window.api.aiKeySet(apiKeyInput)
    if (result?.status) setKeyStatus(result.status)
    if (!result?.ok) {
      setKeyError(result?.error || 'Could not save API key.')
      return
    }
    setApiKeyInput('')
    setKeyMessage('Key saved.')
  }

  const handleRemoveApiKey = async () => {
    setKeyError('')
    setKeyMessage('')
    const result = await window.api.aiKeyRemove()
    if (result?.status) setKeyStatus(result.status)
    if (!result?.ok) {
      setKeyError(result?.error || 'Could not remove API key.')
      return
    }
    setKeyMessage('Stored key removed.')
  }

  const isDarkPreview =
    settings.theme === 'dark' ||
    (settings.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)

  return (
    <div className="flex h-full bg-surface">
      {/* Left navigation rail (clean browser settings pattern) */}
      <nav
        aria-label="Settings sections"
        className="w-48 shrink-0 border-r border-line px-3 py-8 sm:w-52"
      >
        <h1 className="font-display mb-5 px-2.5 text-[15px] font-semibold tracking-tight text-ink">
          Settings
        </h1>
        <div className="space-y-0.5">
          {SECTIONS.map((item) => {
            const active = section === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={[
                  'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors',
                  active
                    ? 'bg-accent-soft font-medium text-accent'
                    : 'text-ink-secondary hover:bg-hover hover:text-ink'
                ].join(' ')}
              >
                <span
                  className={[
                    'h-1.5 w-1.5 rounded-full transition-colors',
                    active ? 'bg-accent' : 'bg-transparent'
                  ].join(' ')}
                />
                <span>{item.label}</span>
              </button>
            )
          })}
        </div>
      </nav>

      {/* Open editorial right pane (hairline rows, zero card soup) */}
      <div className="min-w-0 flex-1 overflow-y-auto px-8 py-9 sm:px-12">
        <div className="max-w-xl">
          {section === 'appearance' ? (
            <>
              <h2 className="font-display text-lg font-medium tracking-tight text-ink">
                Appearance
              </h2>
              <p className="mt-1 text-[13px] text-ink-secondary">
                Choose a neutral surface palette, light or dark mode, and a quiet accent color.
              </p>

              <div className="mt-7 divide-y divide-line border-y border-line">
                {/* Mode */}
                <div className="flex flex-wrap items-center justify-between gap-4 py-5">
                  <div>
                    <div className="text-[13.5px] font-medium text-ink">Mode</div>
                    <div className="mt-0.5 text-xs text-ink-muted">Follow your OS or lock light/dark.</div>
                  </div>
                  <div
                    role="group"
                    aria-label="Theme mode"
                    className="inline-flex rounded-md border border-line bg-chrome p-0.5"
                  >
                    {THEME_OPTIONS.map((option) => {
                      const selected = settings.theme === option.value
                      return (
                        <button
                          key={option.value}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => updateSettings({ theme: option.value })}
                          className={[
                            'rounded-[4px] px-3 py-1 text-xs font-medium transition-colors',
                            selected ? 'bg-elevated text-ink shadow-xs' : 'text-ink-secondary hover:text-ink'
                          ].join(' ')}
                        >
                          {option.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Palette */}
                <div className="py-5">
                  <div className="text-[13.5px] font-medium text-ink">Palette</div>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {Object.entries(PALETTES).map(([id, palette]) => {
                      const active = settings.palette === id
                      const swatch = isDarkPreview ? palette.dark : palette.light
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => updateSettings({ palette: id })}
                          aria-pressed={active}
                          className={[
                            'rounded-xl border p-2.5 text-left transition-all',
                            active
                              ? 'border-accent bg-accent-soft ring-1 ring-accent'
                              : 'border-line bg-elevated/60 hover:border-line-strong'
                          ].join(' ')}
                        >
                          <div
                            style={{ backgroundColor: swatch.frame }}
                            className="mb-2 overflow-hidden rounded-md border border-black/10 p-1.5"
                          >
                            <div className="mb-1 flex gap-1">
                              <span style={{ backgroundColor: swatch.chrome }} className="h-2 w-8 rounded-[2px]" />
                              <span style={{ backgroundColor: swatch.chrome, opacity: 0.4 }} className="h-2 w-6 rounded-[2px]" />
                            </div>
                            <div
                              style={{ backgroundColor: swatch.surface }}
                              className="flex h-6 items-center justify-between rounded-[2px] px-1.5"
                            >
                              <span style={{ backgroundColor: swatch.text, opacity: 0.55 }} className="h-1 w-8 rounded-full" />
                              <span
                                style={{
                                  backgroundColor: (ACCENTS[settings.accent] ?? ACCENTS.tangerine)[
                                    isDarkPreview ? 'dark' : 'light'
                                  ]
                                }}
                                className="h-1.5 w-1.5 rounded-full"
                              />
                            </div>
                          </div>
                          <div className="text-[12px] font-medium text-ink">{palette.label}</div>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Accent */}
                <div className="flex flex-wrap items-center justify-between gap-4 py-5">
                  <div>
                    <div className="text-[13.5px] font-medium text-ink">Accent</div>
                    <div className="mt-0.5 text-xs text-ink-muted">Used sparingly for loading, stars, and focus.</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Accent color">
                    {Object.entries(ACCENTS).map(([id, accent]) => {
                      const selected = settings.accent === id
                      const color = isDarkPreview ? accent.dark : accent.light
                      return (
                        <button
                          key={id}
                          type="button"
                          aria-label={accent.label}
                          aria-pressed={selected}
                          title={accent.label}
                          onClick={() => updateSettings({ accent: id })}
                          style={{ backgroundColor: color }}
                          className={[
                            'flex h-6 w-6 items-center justify-center rounded-full transition-transform hover:scale-110',
                            selected ? 'ring-2 ring-ink ring-offset-2 ring-offset-surface' : ''
                          ].join(' ')}
                        >
                          {selected ? (
                            <svg viewBox="0 0 16 16" fill="none" stroke={isDarkPreview ? '#141413' : '#ffffff'} strokeWidth="2.4" className="h-3 w-3">
                              <path strokeLinecap="round" strokeLinejoin="round" d="m3.5 8.5 3 3 6-6.5" />
                            </svg>
                          ) : null}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </>
          ) : null}

          {section === 'general' ? (
            <>
              <h2 className="font-display text-lg font-medium tracking-tight text-ink">
                General
              </h2>
              <p className="mt-1 text-[13px] text-ink-secondary">
                Default search, homepage shortcut, and download preferences.
              </p>

              <div className="mt-7 divide-y divide-line border-y border-line">
                <div className="flex flex-wrap items-center justify-between gap-4 py-5">
                  <div>
                    <label htmlFor="settings-search-engine" className="block text-[13.5px] font-medium text-ink">
                      Search engine
                    </label>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Used in the address bar and New Tab page.
                    </p>
                  </div>
                  <select
                    id="settings-search-engine"
                    value={settings.searchEngine}
                    onChange={(event) => updateSettings({ searchEngine: event.target.value })}
                    className="h-8 rounded-md border border-line bg-field px-2.5 text-[13px] text-ink outline-none focus:border-ink"
                  >
                    {Object.entries(SEARCH_ENGINES).map(([value, engine]) => (
                      <option key={value} value={value}>
                        {engine.label}
                      </option>
                    ))}
                  </select>
                </div>

                <form onSubmit={handleHomepageSubmit} className="py-5">
                  <label htmlFor="settings-homepage" className="block text-[13.5px] font-medium text-ink">
                    Homepage
                  </label>
                  <p className="mb-3 mt-0.5 text-xs text-ink-muted">
                    Opened when you press Ctrl+Shift+H.
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      id="settings-homepage"
                      type="text"
                      value={homepageInput}
                      onChange={(event) => {
                        setHomepageInput(event.target.value)
                        if (homepageError) setHomepageError('')
                        if (homepageSaved) setHomepageSaved(false)
                      }}
                      placeholder="https://duckduckgo.com"
                      spellCheck={false}
                      className="h-8 min-w-0 flex-1 rounded-md border border-line bg-field px-2.5 text-[13px] text-ink outline-none placeholder:text-ink-muted focus:border-ink"
                    />
                    <button
                      type="submit"
                      className="h-8 shrink-0 rounded-md bg-accent px-3.5 text-xs font-medium text-accent-contrast transition-opacity hover:opacity-90"
                    >
                      Save
                    </button>
                  </div>
                  {homepageError ? (
                    <p className="mt-2 text-xs text-red-600 dark:text-red-400">{homepageError}</p>
                  ) : homepageSaved ? (
                    <p className="mt-2 text-xs text-ink-secondary">Saved.</p>
                  ) : null}
                </form>

                <div className="flex items-center justify-between gap-4 py-5">
                  <div>
                    <div id="settings-ask-download-label" className="text-[13.5px] font-medium text-ink">
                      Ask where to save downloads
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      When off, files save straight to your Downloads folder.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-labelledby="settings-ask-download-label"
                    aria-checked={settings.askBeforeDownload}
                    onClick={() => updateSettings({ askBeforeDownload: !settings.askBeforeDownload })}
                    className={[
                      'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
                      settings.askBeforeDownload ? 'bg-accent' : 'bg-press'
                    ].join(' ')}
                  >
                    <span
                      className={[
                        'inline-block h-3.5 w-3.5 transform rounded-full transition-transform',
                        settings.askBeforeDownload
                          ? 'translate-x-[18px] bg-accent-contrast'
                          : 'translate-x-0.5 bg-elevated'
                      ].join(' ')}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4 py-5">
                  <div>
                    <div id="settings-auto-updates-label" className="text-[13.5px] font-medium text-ink">
                      Automatically check for updates
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Current version: <span className="font-medium tabular-nums text-ink-secondary">v{version}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-labelledby="settings-auto-updates-label"
                    aria-checked={settings.autoCheckUpdates !== false}
                    onClick={() => updateSettings({ autoCheckUpdates: !(settings.autoCheckUpdates !== false) })}
                    className={[
                      'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
                      settings.autoCheckUpdates !== false ? 'bg-accent' : 'bg-press'
                    ].join(' ')}
                  >
                    <span
                      className={[
                        'inline-block h-3.5 w-3.5 transform rounded-full transition-transform',
                        settings.autoCheckUpdates !== false
                          ? 'translate-x-[18px] bg-accent-contrast'
                          : 'translate-x-0.5 bg-elevated'
                      ].join(' ')}
                    />
                  </button>
                </div>
              </div>
            </>
          ) : null}

          {section === 'ai' ? (
            <>
              <h2 className="font-display text-lg font-medium tracking-tight text-ink">
                Backspace AI
              </h2>
              <p className="mt-1 text-[13px] text-ink-secondary">
                Your Groq API key is encrypted with OS credential storage and never exposed to web pages.
              </p>

              <div className="mt-7 border-y border-line py-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <label htmlFor="settings-groq-key" className="text-[13.5px] font-medium text-ink">
                    Groq API key
                  </label>
                  <span className="text-xs text-ink-muted">
                    {keyStatus.source === 'stored'
                      ? 'Key saved'
                      : keyStatus.source === 'env'
                        ? 'Using GROQ_API_KEY env var'
                        : 'Not configured'}
                  </span>
                </div>

                <form onSubmit={handleSaveApiKey} className="flex items-center gap-2">
                  <input
                    id="settings-groq-key"
                    type="password"
                    value={apiKeyInput}
                    onChange={(event) => {
                      setApiKeyInput(event.target.value)
                      if (keyError) setKeyError('')
                      if (keyMessage) setKeyMessage('')
                    }}
                    placeholder={keyStatus.source === 'stored' ? 'Enter a new key to replace' : 'gsk_...'}
                    autoComplete="off"
                    spellCheck={false}
                    className="h-8 min-w-0 flex-1 rounded-md border border-line bg-field px-2.5 text-[13px] text-ink outline-none placeholder:text-ink-muted focus:border-ink"
                  />
                  <button
                    type="submit"
                    disabled={!apiKeyInput.trim()}
                    className="h-8 shrink-0 rounded-md bg-accent px-3.5 text-xs font-medium text-accent-contrast transition-opacity hover:opacity-90 disabled:cursor-default disabled:opacity-35"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveApiKey}
                    disabled={keyStatus.source !== 'stored'}
                    className="h-8 shrink-0 rounded-md border border-line px-3 text-xs font-medium text-ink transition-colors hover:bg-hover disabled:cursor-default disabled:opacity-35"
                  >
                    Remove
                  </button>
                </form>

                {!keyStatus.encryptionAvailable ? (
                  <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
                    OS credential encryption is unavailable; set GROQ_API_KEY instead.
                  </p>
                ) : null}
                {keyError ? (
                  <p className="mt-2 text-xs text-red-600 dark:text-red-400">{keyError}</p>
                ) : keyMessage ? (
                  <p className="mt-2 text-xs text-ink-secondary">{keyMessage}</p>
                ) : null}
              </div>
            </>
          ) : null}

          {section === 'about' ? (
            <div className="ambient-canvas overflow-hidden rounded-2xl border border-line p-8">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-contrast shadow-md">
                  <BackspaceLogo className="h-7 w-7" strokeWidth={1.8} />
                </div>
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">
                      {BRAND.fullName}
                    </h2>
                    <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-accent">
                      v{version}
                    </span>
                  </div>
                  <p className="mt-1 text-[13.5px] text-ink-secondary">{BRAND.tagline}</p>
                </div>
              </div>

              <div className="my-7 border-t border-line" />

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                    Designed &amp; built by
                  </div>
                  <div className="mt-0.5 text-base font-semibold text-ink">{BRAND.author}</div>
                </div>
                <button
                  type="button"
                  onClick={() => window.api.createTab(BRAND.githubUrl)}
                  className="glass-panel inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium text-ink transition-all hover:-translate-y-0.5 hover:bg-elevated"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
                    <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                  </svg>
                  <span>{BRAND.githubHandle}</span>
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
