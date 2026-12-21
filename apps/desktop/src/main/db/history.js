import { isHttpUrl, isStartPageUrl } from '../../renderer/lib/url.js'

const DEFAULT_LIMIT = 200
const MAX_LIMIT = 500

function escapeLikePattern(value) {
  return value.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_')
}

function shouldRecordUrl(url, homepage) {
  return isHttpUrl(url) && !isStartPageUrl(url, homepage)
}

export function recordVisit(db, url, title = '', homepage) {
  if (!shouldRecordUrl(url, homepage)) return false

  const safeTitle = typeof title === 'string' ? title.trim() : ''
  const now = Date.now()

  const stmt = db.prepare(`
    INSERT INTO history (url, title, visited_at, visit_count)
    VALUES (?, ?, ?, 1)
    ON CONFLICT(url) DO UPDATE SET
      title = CASE WHEN excluded.title != '' THEN excluded.title ELSE history.title END,
      visited_at = excluded.visited_at,
      visit_count = history.visit_count + 1
  `)
  stmt.run(url, safeTitle, now)
  return true
}

export function updateHistoryTitle(db, url, title, homepage) {
  if (!shouldRecordUrl(url, homepage)) return false
  if (typeof title !== 'string') return false

  const safeTitle = title.trim()
  if (!safeTitle) return false

  const stmt = db.prepare(`
    UPDATE history
    SET title = ?
    WHERE url = ?
  `)
  const info = stmt.run(safeTitle, url)
  return info.changes > 0
}

export function searchHistory(db, query = '', limit = DEFAULT_LIMIT) {
  const safeQuery = typeof query === 'string' ? query.trim() : ''
  const safeLimit = Number.isInteger(limit)
    ? Math.min(Math.max(limit, 1), MAX_LIMIT)
    : DEFAULT_LIMIT

  if (!safeQuery) {
    const stmt = db.prepare(`
      SELECT id, url, title, visited_at, visit_count
      FROM history
      ORDER BY visited_at DESC
      LIMIT ?
    `)
    return stmt.all(safeLimit)
  }

  const pattern = `%${escapeLikePattern(safeQuery)}%`
  const stmt = db.prepare(`
    SELECT id, url, title, visited_at, visit_count
    FROM history
    WHERE url LIKE ? ESCAPE '\\' OR title LIKE ? ESCAPE '\\'
    ORDER BY visited_at DESC
    LIMIT ?
  `)
  return stmt.all(pattern, pattern, safeLimit)
}

export function deleteHistoryItem(db, id) {
  const stmt = db.prepare(`
    DELETE FROM history
    WHERE id = ?
  `)
  const info = stmt.run(id)
  return { deleted: info.changes > 0 }
}

export function clearHistory(db) {
  const stmt = db.prepare('DELETE FROM history')
  const info = stmt.run()
  return { deletedCount: info.changes }
}
