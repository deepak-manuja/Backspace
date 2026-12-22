import { app } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import { isHttpUrl } from '../renderer/lib/url.js'

const MAX_TASKS = 50
const MAX_TASK_LENGTH = 160
const MAX_QUICK_LINKS = 16
const MAX_TITLE_LENGTH = 40
const MAX_NAME_LENGTH = 40
const MAX_FOCUS_LENGTH = 140

const DEFAULT_QUICK_LINKS = [
  { id: 'link-ddg', title: 'DuckDuckGo', url: 'https://duckduckgo.com' },
  { id: 'link-gh', title: 'GitHub', url: 'https://github.com' },
  { id: 'link-yt', title: 'YouTube', url: 'https://www.youtube.com' },
  { id: 'link-wp', title: 'Wikipedia', url: 'https://en.wikipedia.org' },
  { id: 'link-hn', title: 'Hacker News', url: 'https://news.ycombinator.com' },
  { id: 'link-rd', title: 'Reddit', url: 'https://www.reddit.com' }
]

export const DEFAULT_NEWTAB_STATE = Object.freeze({
  displayName: '',
  focusText: '',
  tasks: [],
  quickLinks: DEFAULT_QUICK_LINKS,
  showClock: true,
  showFocus: true,
  showTasks: true,
  showQuickLinks: true,
  showBookmarks: true
})

let storePath = null
let currentState = {
  ...DEFAULT_NEWTAB_STATE,
  tasks: [],
  quickLinks: DEFAULT_QUICK_LINKS.map((item) => ({ ...item }))
}

function sanitizeTasks(rawTasks) {
  if (!Array.isArray(rawTasks)) return null
  const clean = []
  for (const item of rawTasks.slice(0, MAX_TASKS)) {
    if (!item || typeof item !== 'object') continue
    if (typeof item.id !== 'string' || !item.id || item.id.length > 80) continue
    if (typeof item.text !== 'string') continue
    const text = item.text.trim().slice(0, MAX_TASK_LENGTH)
    if (!text) continue
    clean.push({
      id: item.id,
      text,
      done: Boolean(item.done)
    })
  }
  return clean
}

function sanitizeQuickLinks(rawLinks) {
  if (!Array.isArray(rawLinks)) return null
  const clean = []
  for (const item of rawLinks.slice(0, MAX_QUICK_LINKS)) {
    if (!item || typeof item !== 'object') continue
    if (typeof item.id !== 'string' || !item.id || item.id.length > 80) continue
    if (typeof item.title !== 'string' || typeof item.url !== 'string') continue
    const trimmedUrl = item.url.trim()
    if (!isHttpUrl(trimmedUrl)) continue
    const title = item.title.trim().slice(0, MAX_TITLE_LENGTH) || new URL(trimmedUrl).hostname
    clean.push({
      id: item.id,
      title,
      url: new URL(trimmedUrl).toString()
    })
  }
  return clean
}

function validatePartial(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const valid = {}

  if (typeof raw.displayName === 'string') {
    valid.displayName = raw.displayName.trim().slice(0, MAX_NAME_LENGTH)
  }
  if (typeof raw.focusText === 'string') {
    valid.focusText = raw.focusText.trim().slice(0, MAX_FOCUS_LENGTH)
  }

  const tasks = sanitizeTasks(raw.tasks)
  if (tasks !== null) valid.tasks = tasks

  const quickLinks = sanitizeQuickLinks(raw.quickLinks)
  if (quickLinks !== null) valid.quickLinks = quickLinks

  for (const key of ['showClock', 'showFocus', 'showTasks', 'showQuickLinks', 'showBookmarks']) {
    if (typeof raw[key] === 'boolean') {
      valid[key] = raw[key]
    }
  }

  return valid
}

function writeAtomically(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`
  try {
    fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8')
    fs.renameSync(tempPath, filePath)
  } catch (error) {
    try {
      fs.unlinkSync(tempPath)
    } catch {
      // Ignore cleanup failure if temp file wasn't created.
    }
    throw error
  }
}

export function loadNewTabState(filePath = path.join(app.getPath('userData'), 'newtab.json')) {
  storePath = filePath
  let loaded = {}
  try {
    loaded = JSON.parse(fs.readFileSync(filePath, 'utf8'))
  } catch {
    loaded = {}
  }

  const valid = validatePartial(loaded)
  currentState = {
    ...DEFAULT_NEWTAB_STATE,
    tasks: [],
    quickLinks: DEFAULT_QUICK_LINKS.map((item) => ({ ...item })),
    ...valid
  }
  return getNewTabState()
}

export function getNewTabState() {
  return {
    ...currentState,
    tasks: currentState.tasks.map((t) => ({ ...t })),
    quickLinks: currentState.quickLinks.map((l) => ({ ...l }))
  }
}

export function updateNewTabState(partial) {
  const valid = validatePartial(partial)
  currentState = {
    ...currentState,
    ...valid
  }
  if (storePath) {
    writeAtomically(storePath, currentState)
  }
  return getNewTabState()
}
