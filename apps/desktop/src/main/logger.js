import { app, dialog } from 'electron'
import fs from 'node:fs'
import path from 'node:path'

function getLogFilePath() {
  return path.join(app.getPath('userData'), 'logs', 'backspace.log')
}

function formatEntry(level, message, details) {
  const timestamp = new Date().toISOString()
  const extra =
    details instanceof Error
      ? `\n${details.stack || details.message}`
      : details !== undefined
        ? ` ${String(details)}`
        : ''
  return `[${timestamp}] [${level}] ${message}${extra}\n`
}

export function writeLog(level, message, details, logFilePath) {
  try {
    const filePath = logFilePath ?? getLogFilePath()
    fs.mkdirSync(path.dirname(filePath), { recursive: true })
    fs.appendFileSync(filePath, formatEntry(level, message, details), 'utf8')
  } catch {
    // Logging must never throw and mask the underlying error.
  }
}

export function initCrashHandlers() {
  process.on('uncaughtException', (error) => {
    writeLog('FATAL', 'Uncaught exception in main process', error)
    try {
      const detail = error instanceof Error ? error.message : String(error)
      dialog.showErrorBox(
        'Backspace encountered an unexpected error',
        `${detail}\n\nDetails were saved to:\n${getLogFilePath()}`
      )
    } catch {
      // Ignore dialog failure if the app crashed before native UI initialized.
    }
    app.exit(1)
  })

  process.on('unhandledRejection', (reason) => {
    writeLog('ERROR', 'Unhandled promise rejection in main process', reason)
  })
}
