import { app } from 'electron'
import { autoUpdater } from 'electron-updater'
import { writeLog } from './logger.js'

const STARTUP_CHECK_DELAY_MS = 10_000
const CHECK_INTERVAL_MS = 4 * 60 * 60 * 1000 // 4 hours

const INITIAL_STATE = Object.freeze({
  status: 'idle', // idle | checking | available | downloading | ready | error
  version: '',
  percent: 0,
  message: ''
})

let currentState = { ...INITIAL_STATE }
let startupTimer = null
let intervalTimer = null
let activeUpdater = null
let activeApp = null
let activeWriteLog = writeLog
let activeGetSettings = () => ({ autoCheckUpdates: true })
let onStateChange = null
let initialized = false

function emitState(next) {
  currentState = {
    ...INITIAL_STATE,
    ...next
  }
  try {
    onStateChange?.(getUpdateState())
  } catch {
    // Ignore listener errors so updater state transitions never crash main.
  }
}

function logEvent(level, message, details) {
  activeWriteLog(level, `[updater] ${message}`, details)
}

function formatErrorMessage(error) {
  if (!error) return 'Update check failed.'
  if (typeof error === 'string') return error
  return error.message || 'Update check failed.'
}

function clearTimers() {
  if (startupTimer !== null) {
    clearTimeout(startupTimer)
    startupTimer = null
  }
  if (intervalTimer !== null) {
    clearInterval(intervalTimer)
    intervalTimer = null
  }
}

function shouldAutoCheck() {
  try {
    return activeGetSettings()?.autoCheckUpdates !== false
  } catch {
    return true
  }
}

export function getUpdateState() {
  return { ...currentState }
}

export async function checkForUpdates({ manual = false } = {}) {
  if (!activeApp || !activeUpdater) {
    return getUpdateState()
  }

  if (!activeApp.isPackaged) {
    logEvent('INFO', `Skipping update check in development build (manual=${manual}).`)
    if (manual) {
      emitState({
        status: 'idle',
        version: '',
        percent: 0,
        message: 'Updates are available in packaged builds.'
      })
    }
    return getUpdateState()
  }

  if (!manual && !shouldAutoCheck()) {
    logEvent('INFO', 'Skipping automatic update check (disabled in settings).')
    return getUpdateState()
  }

  if (currentState.status === 'checking' || currentState.status === 'downloading') {
    return getUpdateState()
  }

  try {
    await activeUpdater.checkForUpdates()
  } catch (error) {
    const message = formatErrorMessage(error)
    logEvent('ERROR', `checkForUpdates failed: ${message}`, error)
    emitState({
      status: 'error',
      version: currentState.version,
      percent: 0,
      message
    })
  }

  return getUpdateState()
}

export function quitAndInstall() {
  if (!activeApp?.isPackaged || !activeUpdater || currentState.status !== 'ready') {
    return { started: false }
  }

  try {
    logEvent('INFO', `Installing downloaded update v${currentState.version || 'unknown'} and restarting.`)
    activeUpdater.quitAndInstall()
    return { started: true }
  } catch (error) {
    const message = formatErrorMessage(error)
    logEvent('ERROR', `quitAndInstall failed: ${message}`, error)
    emitState({
      status: 'error',
      version: currentState.version,
      percent: 0,
      message
    })
    return { started: false, error: message }
  }
}

export function initUpdater({
  getSettings,
  onState,
  electronApp = app,
  updater = autoUpdater,
  log = writeLog,
  startupDelayMs = STARTUP_CHECK_DELAY_MS,
  intervalMs = CHECK_INTERVAL_MS
} = {}) {
  disposeUpdater()

  activeApp = electronApp
  activeUpdater = updater
  activeWriteLog = log
  activeGetSettings = typeof getSettings === 'function' ? getSettings : () => ({ autoCheckUpdates: true })
  onStateChange = typeof onState === 'function' ? onState : null
  currentState = { ...INITIAL_STATE }

  if (!activeApp.isPackaged) {
    logEvent('INFO', 'Auto-updater disabled in development build.')
    initialized = true
    return getUpdateState()
  }

  activeUpdater.autoDownload = true
  activeUpdater.autoInstallOnAppQuit = true
  activeUpdater.logger = {
    info: (msg) => logEvent('INFO', msg),
    warn: (msg) => logEvent('WARN', msg),
    error: (msg) => logEvent('ERROR', msg),
    debug: () => {}
  }

  activeUpdater.on('checking-for-update', () => {
    logEvent('INFO', 'Checking for updates...')
    emitState({ status: 'checking', version: '', percent: 0, message: '' })
  })

  activeUpdater.on('update-available', (info) => {
    const version = info?.version ? String(info.version) : ''
    logEvent('INFO', `Update available: ${version || 'unknown'}`)
    emitState({ status: 'available', version, percent: 0, message: '' })
  })

  activeUpdater.on('update-not-available', (info) => {
    const version = info?.version ? String(info.version) : ''
    logEvent('INFO', `No updates available (latest: ${version || 'current'}).`)
    emitState({ status: 'idle', version: '', percent: 0, message: '' })
  })

  activeUpdater.on('download-progress', (progress) => {
    const rawPercent = typeof progress?.percent === 'number' ? progress.percent : 0
    const percent = Math.max(0, Math.min(100, Math.round(rawPercent)))
    logEvent('INFO', `Download progress: ${percent}%`)
    emitState({
      status: 'downloading',
      version: currentState.version,
      percent,
      message: ''
    })
  })

  activeUpdater.on('update-downloaded', (info) => {
    const version = info?.version ? String(info.version) : currentState.version
    logEvent('INFO', `Update downloaded and ready to install: ${version || 'unknown'}`)
    emitState({
      status: 'ready',
      version,
      percent: 100,
      message: ''
    })
  })

  activeUpdater.on('error', (error) => {
    const message = formatErrorMessage(error)
    logEvent('ERROR', `Updater error: ${message}`, error)
    emitState({
      status: 'error',
      version: currentState.version,
      percent: 0,
      message
    })
  })

  startupTimer = setTimeout(() => {
    startupTimer = null
    void checkForUpdates({ manual: false })
  }, startupDelayMs)

  intervalTimer = setInterval(() => {
    void checkForUpdates({ manual: false })
  }, intervalMs)

  initialized = true
  logEvent('INFO', `Auto-updater initialized (startup delay ${startupDelayMs}ms, interval ${intervalMs}ms).`)
  return getUpdateState()
}

export function disposeUpdater() {
  clearTimers()
  if (initialized && activeUpdater?.removeAllListeners) {
    for (const eventName of [
      'checking-for-update',
      'update-available',
      'update-not-available',
      'download-progress',
      'update-downloaded',
      'error'
    ]) {
      activeUpdater.removeAllListeners(eventName)
    }
  }
  initialized = false
  activeUpdater = null
  activeApp = null
  onStateChange = null
  currentState = { ...INITIAL_STATE }
}
