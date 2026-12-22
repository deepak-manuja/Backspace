import { app, screen } from 'electron'
import fs from 'node:fs'
import path from 'node:path'

const DEFAULT_WIDTH = 1200
const DEFAULT_HEIGHT = 800
const MIN_VISIBLE_PX = 64
const SAVE_DEBOUNCE_MS = 250

function getStatePath() {
  return path.join(app.getPath('userData'), 'window-state.json')
}

function isVisibleOnDisplays(bounds, displays) {
  if (!Number.isFinite(bounds.x) || !Number.isFinite(bounds.y)) return false
  return displays.some(({ workArea }) => {
    const overlapX = Math.min(bounds.x + bounds.width, workArea.x + workArea.width) - Math.max(bounds.x, workArea.x)
    const overlapY = Math.min(bounds.y + bounds.height, workArea.y + workArea.height) - Math.max(bounds.y, workArea.y)
    return overlapX >= MIN_VISIBLE_PX && overlapY >= MIN_VISIBLE_PX
  })
}

export function validateWindowState(raw, displays = screen.getAllDisplays()) {
  const defaults = {
    width: DEFAULT_WIDTH,
    height: DEFAULT_HEIGHT,
    x: undefined,
    y: undefined,
    isMaximized: false
  }

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return defaults
  }

  const width =
    Number.isFinite(raw.width) && raw.width >= 400 ? Math.round(raw.width) : DEFAULT_WIDTH
  const height =
    Number.isFinite(raw.height) && raw.height >= 300 ? Math.round(raw.height) : DEFAULT_HEIGHT
  const isMaximized = raw.isMaximized === true

  if (
    Number.isFinite(raw.x) &&
    Number.isFinite(raw.y) &&
    isVisibleOnDisplays({ x: Math.round(raw.x), y: Math.round(raw.y), width, height }, displays)
  ) {
    return {
      width,
      height,
      x: Math.round(raw.x),
      y: Math.round(raw.y),
      isMaximized
    }
  }

  return { ...defaults, width, height, isMaximized }
}

export function loadWindowState(filePath = getStatePath()) {
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'))
    return validateWindowState(parsed)
  } catch {
    return validateWindowState(null)
  }
}

export function saveWindowState(state, filePath = getStatePath()) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`
  try {
    fs.writeFileSync(tempPath, JSON.stringify(state, null, 2), 'utf8')
    fs.renameSync(tempPath, filePath)
  } catch {
    try {
      fs.unlinkSync(tempPath)
    } catch {
      // Ignore cleanup failure if temp file was never created.
    }
  }
}

export function trackWindowState(window, initialState, filePath = getStatePath()) {
  let state = { ...initialState }
  let timerId = null

  const capture = () => {
    if (window.isDestroyed()) return
    const maximized = window.isMaximized()
    state.isMaximized = maximized
    if (!maximized && !window.isMinimized() && !window.isFullScreen()) {
      const bounds = window.getBounds()
      state.x = bounds.x
      state.y = bounds.y
      state.width = bounds.width
      state.height = bounds.height
    }
  }

  const flush = () => {
    if (timerId) {
      clearTimeout(timerId)
      timerId = null
    }
    capture()
    saveWindowState(state, filePath)
  }

  const scheduleSave = () => {
    capture()
    if (timerId) clearTimeout(timerId)
    timerId = setTimeout(flush, SAVE_DEBOUNCE_MS)
  }

  for (const eventName of ['resize', 'move', 'maximize', 'unmaximize']) {
    window.on(eventName, scheduleSave)
  }
  window.on('close', flush)
}
