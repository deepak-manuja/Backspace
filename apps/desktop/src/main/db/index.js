import { app } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import Database from 'better-sqlite3'

let db = null

export function runMigrations(database) {
  const currentVersion = database.pragma('user_version', { simple: true })

  if (currentVersion < 1) {
    const migrateV1 = database.transaction(() => {
      database.exec(`
        CREATE TABLE IF NOT EXISTS history (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          url TEXT NOT NULL,
          title TEXT NOT NULL DEFAULT '',
          visited_at INTEGER NOT NULL,
          visit_count INTEGER NOT NULL DEFAULT 1
        );

        CREATE UNIQUE INDEX IF NOT EXISTS idx_history_url ON history (url);
        CREATE INDEX IF NOT EXISTS idx_history_visited_at ON history (visited_at DESC);

        CREATE TABLE IF NOT EXISTS bookmarks (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          url TEXT NOT NULL UNIQUE,
          title TEXT NOT NULL DEFAULT '',
          favicon TEXT NOT NULL DEFAULT '',
          created_at INTEGER NOT NULL
        );

        PRAGMA user_version = 1;
      `)
    })
    migrateV1()
  }
}

export function openDatabase(dbPath = path.join(app.getPath('userData'), 'backspace.db')) {
  if (db) return db

  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true })
  }

  db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  runMigrations(db)
  return db
}

export function getDatabase() {
  if (!db) {
    throw new Error('Database has not been opened yet.')
  }
  return db
}

export function closeDatabase() {
  if (db) {
    db.close()
    db = null
  }
}
