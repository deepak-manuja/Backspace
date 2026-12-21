import { isHttpUrl } from '../../renderer/lib/url.js'

export function listBookmarks(db) {
  const stmt = db.prepare(`
    SELECT id, url, title, favicon, created_at
    FROM bookmarks
    ORDER BY created_at ASC, id ASC
  `)
  return stmt.all()
}

export function isBookmarked(db, url) {
  if (!isHttpUrl(url)) return false
  const stmt = db.prepare(`
    SELECT 1
    FROM bookmarks
    WHERE url = ?
    LIMIT 1
  `)
  return Boolean(stmt.get(url))
}

export function toggleBookmark(db, { url, title = '', favicon = '' }) {
  if (!isHttpUrl(url)) {
    throw new Error('Only http and https URLs can be bookmarked.')
  }

  const safeTitle = typeof title === 'string' ? title.trim() : ''
  const safeFavicon = typeof favicon === 'string' ? favicon.trim() : ''

  const runToggle = db.transaction(() => {
    const existing = db.prepare('SELECT id FROM bookmarks WHERE url = ? LIMIT 1').get(url)
    if (existing) {
      db.prepare('DELETE FROM bookmarks WHERE id = ?').run(existing.id)
      return { bookmarked: false, bookmark: null }
    }

    const createdAt = Date.now()
    const info = db
      .prepare(`
        INSERT INTO bookmarks (url, title, favicon, created_at)
        VALUES (?, ?, ?, ?)
      `)
      .run(url, safeTitle, safeFavicon, createdAt)

    return {
      bookmarked: true,
      bookmark: {
        id: Number(info.lastInsertRowid),
        url,
        title: safeTitle,
        favicon: safeFavicon,
        created_at: createdAt
      }
    }
  })

  return runToggle()
}

export function deleteBookmark(db, id) {
  const stmt = db.prepare(`
    DELETE FROM bookmarks
    WHERE id = ?
  `)
  const info = stmt.run(id)
  return { deleted: info.changes > 0 }
}
