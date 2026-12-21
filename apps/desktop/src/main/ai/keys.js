import { app, safeStorage } from 'electron'
import fs from 'node:fs'
import path from 'node:path'

const KEY_FILENAME = 'groq-key.enc'
const MAX_KEY_LENGTH = 256

function getKeyFilePath() {
  return path.join(app.getPath('userData'), KEY_FILENAME)
}

function readStoredApiKey(filePath = getKeyFilePath()) {
  if (!safeStorage.isEncryptionAvailable()) return null
  if (!fs.existsSync(filePath)) return null
  try {
    const encrypted = fs.readFileSync(filePath)
    const decrypted = safeStorage.decryptString(encrypted).trim()
    return decrypted || null
  } catch {
    return null
  }
}

export function getApiKey(filePath = getKeyFilePath()) {
  const stored = readStoredApiKey(filePath)
  if (stored) return stored

  const envKey = process.env.GROQ_API_KEY?.trim()
  return envKey || null
}

export function getKeyStatus(filePath = getKeyFilePath()) {
  const encryptionAvailable = safeStorage.isEncryptionAvailable()
  if (readStoredApiKey(filePath)) {
    return { hasKey: true, source: 'stored', encryptionAvailable }
  }
  if (process.env.GROQ_API_KEY?.trim()) {
    return { hasKey: true, source: 'env', encryptionAvailable }
  }
  return { hasKey: false, source: 'none', encryptionAvailable }
}

export function saveApiKey(rawKey, filePath = getKeyFilePath()) {
  if (!safeStorage.isEncryptionAvailable()) {
    return {
      ok: false,
      error: 'OS credential encryption is unavailable on this system.',
      status: getKeyStatus(filePath)
    }
  }

  if (typeof rawKey !== 'string') {
    return { ok: false, error: 'Enter a valid API key.', status: getKeyStatus(filePath) }
  }

  const trimmed = rawKey.trim()
  if (!trimmed || trimmed.length > MAX_KEY_LENGTH || /\s/.test(trimmed)) {
    return {
      ok: false,
      error: 'API key must be non-empty without spaces.',
      status: getKeyStatus(filePath)
    }
  }

  const dir = path.dirname(filePath)
  fs.mkdirSync(dir, { recursive: true })
  const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`
  try {
    const encrypted = safeStorage.encryptString(trimmed)
    fs.writeFileSync(tempPath, encrypted)
    fs.renameSync(tempPath, filePath)
  } catch {
    try {
      fs.unlinkSync(tempPath)
    } catch {
      // Ignore cleanup errors if temp file wasn't created.
    }
    return { ok: false, error: 'Failed to save API key.', status: getKeyStatus(filePath) }
  }

  return { ok: true, status: getKeyStatus(filePath) }
}

export function removeApiKey(filePath = getKeyFilePath()) {
  try {
    fs.unlinkSync(filePath)
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      return { ok: false, error: 'Failed to remove API key.', status: getKeyStatus(filePath) }
    }
  }
  return { ok: true, status: getKeyStatus(filePath) }
}
