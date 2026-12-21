import { app, session, shell } from 'electron'
import fs from 'node:fs'
import path from 'node:path'

const THROTTLE_MS = 250
const WINDOWS_RESERVED_NAME = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i

export function sanitizeFilename(rawName) {
  const base = String(rawName ?? '')
    .replaceAll('\\', '/')
    .split('/')
    .pop() ?? ''

  let cleaned = base
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
    .replace(/[\s.]+$/g, '')
    .trim()

  if (!cleaned || cleaned === '.' || cleaned === '..') {
    cleaned = 'download'
  }

  if (WINDOWS_RESERVED_NAME.test(cleaned)) {
    cleaned = `_${cleaned}`
  }

  return cleaned
}

export function getUniqueSavePath(directory, rawFilename) {
  const safeName = sanitizeFilename(rawFilename)
  const { name, ext } = path.parse(safeName)
  let candidate = path.join(directory, safeName)
  let suffix = 1

  while (fs.existsSync(candidate)) {
    candidate = path.join(directory, `${name} (${suffix})${ext}`)
    suffix += 1
  }

  return candidate
}

function serializeRecord(record) {
  return {
    id: record.id,
    filename: record.filename,
    savePath: record.savePath,
    totalBytes: record.totalBytes,
    receivedBytes: record.receivedBytes,
    speedBytesPerSec: record.speedBytesPerSec,
    state: record.state,
    startedAt: record.startedAt
  }
}

export class DownloadManager {
  constructor({ getSettings, onChange }) {
    this.getSettings = getSettings
    this.onChange = onChange
    this.records = new Map()
    this.items = new Map()
    this.nextId = 1
    this.lastEmitAt = 0
    this.emitTimer = null
    this.attachedSessions = new Set()
  }

  attach(targetSession = session.defaultSession) {
    if (this.attachedSessions.has(targetSession)) return
    if (!this.handleWillDownload) {
      this.handleWillDownload = (_event, item) => {
        this.registerDownload(item)
      }
    }
    targetSession.on('will-download', this.handleWillDownload)
    this.attachedSessions.add(targetSession)
  }

  detach() {
    if (this.handleWillDownload) {
      for (const targetSession of this.attachedSessions) {
        targetSession.removeListener('will-download', this.handleWillDownload)
      }
    }
    this.attachedSessions.clear()
    if (this.emitTimer) {
      clearTimeout(this.emitTimer)
      this.emitTimer = null
    }
    this.items.clear()
  }

  list() {
    return Array.from(this.records.values())
      .sort((a, b) => b.startedAt - a.startedAt || b.id - a.id)
      .map(serializeRecord)
  }

  emitNow() {
    if (this.emitTimer) {
      clearTimeout(this.emitTimer)
      this.emitTimer = null
    }
    this.lastEmitAt = Date.now()
    this.onChange?.(this.list())
  }

  emitThrottled() {
    const elapsed = Date.now() - this.lastEmitAt
    if (elapsed >= THROTTLE_MS) {
      this.emitNow()
      return
    }
    if (this.emitTimer) return
    this.emitTimer = setTimeout(() => {
      this.emitTimer = null
      this.lastEmitAt = Date.now()
      this.onChange?.(this.list())
    }, THROTTLE_MS - elapsed)
  }

  registerDownload(item) {
    const id = this.nextId++
    const downloadsDir = app.getPath('downloads')
    const safeFilename = sanitizeFilename(item.getFilename())
    const { askBeforeDownload } = this.getSettings()
    let savePath = ''

    if (askBeforeDownload) {
      item.setSaveDialogOptions({
        title: 'Save As',
        defaultPath: path.join(downloadsDir, safeFilename)
      })
    } else {
      fs.mkdirSync(downloadsDir, { recursive: true })
      savePath = getUniqueSavePath(downloadsDir, safeFilename)
      item.setSavePath(savePath)
    }

    const now = Date.now()
    const record = {
      id,
      filename: savePath ? path.basename(savePath) : safeFilename,
      savePath,
      totalBytes: item.getTotalBytes(),
      receivedBytes: item.getReceivedBytes(),
      speedBytesPerSec: 0,
      state: 'progressing',
      startedAt: now
    }

    let lastBytes = record.receivedBytes
    let lastSampleAt = now

    this.records.set(id, record)
    this.items.set(id, item)
    this.emitNow()

    item.on('updated', (_event, state) => {
      if (!this.records.has(id)) return
      const sampleAt = Date.now()
      const currentBytes = item.getReceivedBytes()
      const dt = (sampleAt - lastSampleAt) / 1000

      if (dt >= 0.2) {
        const deltaBytes = Math.max(0, currentBytes - lastBytes)
        record.speedBytesPerSec = Math.round(deltaBytes / dt)
        lastBytes = currentBytes
        lastSampleAt = sampleAt
      }

      const currentSavePath = item.getSavePath()
      if (currentSavePath) {
        record.savePath = currentSavePath
        record.filename = path.basename(currentSavePath)
      }

      record.receivedBytes = currentBytes
      record.totalBytes = item.getTotalBytes()
      record.state = state === 'interrupted' ? 'interrupted' : 'progressing'
      this.emitThrottled()
    })

    item.once('done', (_event, state) => {
      this.items.delete(id)
      if (!this.records.has(id)) return
      const finalSavePath = item.getSavePath()
      if (finalSavePath) {
        record.savePath = finalSavePath
        record.filename = path.basename(finalSavePath)
      }

      record.receivedBytes = item.getReceivedBytes()
      record.totalBytes = item.getTotalBytes()
      record.speedBytesPerSec = 0
      record.state =
        state === 'completed'
          ? 'completed'
          : state === 'cancelled'
            ? 'cancelled'
            : 'interrupted'

      this.emitNow()
    })
  }

  cancel(id) {
    const item = this.items.get(id)
    if (!item) return { cancelled: false }
    item.cancel()
    return { cancelled: true }
  }

  async openFile(id) {
    const record = this.records.get(id)
    if (!record || record.state !== 'completed' || !record.savePath) {
      return { opened: false, error: 'Not a completed download.' }
    }
    if (!fs.existsSync(record.savePath)) {
      return { opened: false, error: 'File no longer exists.' }
    }
    const error = await shell.openPath(record.savePath)
    return error ? { opened: false, error } : { opened: true }
  }

  showInFolder(id) {
    const record = this.records.get(id)
    if (!record || !record.savePath || !fs.existsSync(record.savePath)) {
      return { shown: false }
    }
    shell.showItemInFolder(record.savePath)
    return { shown: true }
  }

  remove(id) {
    const record = this.records.get(id)
    if (!record) return { removed: false }
    if (record.state === 'progressing') {
      const item = this.items.get(id)
      item?.cancel()
      this.items.delete(id)
    }
    this.records.delete(id)
    this.emitNow()
    return { removed: true }
  }
}
