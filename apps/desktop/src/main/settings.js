import { app, nativeTheme } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import { DEFAULT_URL, SEARCH_ENGINES, isHttpUrl } from '../renderer/lib/url.js'
import { PALETTES, ACCENTS, DEFAULT_PALETTE, DEFAULT_ACCENT } from '../renderer/lib/themes.js'

const VALID_SEARCH_ENGINES = new Set(Object.keys(SEARCH_ENGINES))
const VALID_THEMES = new Set(['system', 'light', 'dark'])
const VALID_PALETTES = new Set(Object.keys(PALETTES))
const VALID_ACCENTS = new Set(Object.keys(ACCENTS))

export const DEFAULT_SETTINGS = Object.freeze({
  searchEngine: 'duckduckgo',
  homepage: DEFAULT_URL,
  theme: 'system',
  palette: DEFAULT_PALETTE,
  accent: DEFAULT_ACCENT,
  askBeforeDownload: false,
  autoCheckUpdates: true
})

let settingsPath = null
let currentSettings = { ...DEFAULT_SETTINGS }

function validatePartialSettings(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {}
  }

  const valid = {}

  if (typeof raw.searchEngine === 'string' && VALID_SEARCH_ENGINES.has(raw.searchEngine)) {
    valid.searchEngine = raw.searchEngine
  }

  if (typeof raw.homepage === 'string') {
    const trimmed = raw.homepage.trim()
    if (isHttpUrl(trimmed)) {
      valid.homepage = new URL(trimmed).toString()
    }
  }

  if (typeof raw.theme === 'string' && VALID_THEMES.has(raw.theme)) {
    valid.theme = raw.theme
  }

  if (typeof raw.palette === 'string') {
    const normalized = raw.palette === 'pillow' ? 'stone' : raw.palette
    if (VALID_PALETTES.has(normalized)) {
      valid.palette = normalized
    }
  }

  if (typeof raw.accent === 'string' && VALID_ACCENTS.has(raw.accent)) {
    valid.accent = raw.accent
  }

  if (typeof raw.askBeforeDownload === 'boolean') {
    valid.askBeforeDownload = raw.askBeforeDownload
  }

  if (typeof raw.autoCheckUpdates === 'boolean') {
    valid.autoCheckUpdates = raw.autoCheckUpdates
  }

  return valid
}

function writeSettingsAtomically(filePath, data) {
  const dir = path.dirname(filePath)
  fs.mkdirSync(dir, { recursive: true })
  const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`
  try {
    fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8')
    fs.renameSync(tempPath, filePath)
  } catch (error) {
    try {
      fs.unlinkSync(tempPath)
    } catch {
      // Ignore cleanup failure if the temp file was never created.
    }
    throw error
  }
}

export function loadSettings(filePath = path.join(app.getPath('userData'), 'settings.json')) {
  settingsPath = filePath
  let loaded = {}

  try {
    const content = fs.readFileSync(filePath, 'utf8')
    loaded = JSON.parse(content)
  } catch {
    loaded = {}
  }

  currentSettings = {
    ...DEFAULT_SETTINGS,
    ...validatePartialSettings(loaded)
  }
  nativeTheme.themeSource = currentSettings.theme
  return getSettings()
}

export function getSettings() {
  return { ...currentSettings }
}

export function updateSettings(partial) {
  const validPatch = validatePartialSettings(partial)
  const nextSettings = {
    ...currentSettings,
    ...validPatch
  }

  currentSettings = nextSettings
  nativeTheme.themeSource = currentSettings.theme

  if (settingsPath) {
    writeSettingsAtomically(settingsPath, currentSettings)
  }

  return getSettings()
}
