# Backspace Browser

**The browser that reads the page with you.**

A calm, fast, privacy-first Windows desktop browser built with Electron, React, Tailwind CSS, SQLite, and streaming Groq AI.

---

## Features

- **Tabbed Browsing:** Floating-pill tabs integrated into a seamless Windows title bar, favicon + loading spinner per tab, `target="_blank"` / `window.open()` routed into tabs, and clean `WebContentsView` disposal on close.
- **Private / Incognito Tabs (`Ctrl+Shift+N`):** Isolated in-memory Electron session (no `persist:` prefix), zero history recorded, stealth obsidian UI, popups stay private, and storage/cache/auth cache are wiped automatically when the last private tab closes.
- **Built-in AI Sidebar (`Ctrl+Shift+Y`):** One-click **Summarize this page** plus per-tab streaming chat powered by Groq (`openai/gpt-oss-120b` by default, configurable in one constant). Renders safe Markdown only.
- **Local History & Bookmarks (SQLite):** Instant debounced History page (`Ctrl+H`) grouped by day with search, delete, and confirmed clear-all; toolbar bookmark star (`Ctrl+D`) and Bookmarks Bar with click, middle-click (new tab), and inline right-click delete.
- **Downloads Manager (`Ctrl+J`):** Filename sanitization, automatic non-overwrite numbering (`file (1).ext`), optional Save As dialog, throttled progress updates, cancel, open (path-validated), show in folder, and remove.
- **Smart Address Bar (`Ctrl+L`):** URL vs. search detection, live search-engine switching (DuckDuckGo / Google / Bing), security/internal page badges, and instant suggestions from bookmarks & history.
- **Customizable Themes & New Tab Page:** Three curated palettes (**Stone**, **Catppuccin**, **Rosé Pine**), Light / Dark / System modes, eight accent colors, live clock & greeting, daily focus, daily tasks checklist, quick links with crisp brand icons & favicons, and saved bookmark tiles.
- **Production Hardening:** Single-instance lock, persistent window bounds & maximized state, crash logging (`userData/logs/backspace.log`) with error dialog, DevTools & default menu disabled in production, and strict production Content-Security-Policy.

### Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+T` / `Ctrl+W` | New tab / Close active tab |
| `Ctrl+Shift+N` | New private (incognito) tab |
| `Ctrl+Tab` / `Ctrl+Shift+Tab` | Next / Previous tab |
| `Ctrl+1..8` / `Ctrl+9` | Jump to tab N / Last tab |
| `Ctrl+L` | Focus and select address bar |
| `Ctrl+R` / `F5` / `Ctrl+Shift+R` | Reload / Hard reload |
| `Alt+Left` / `Alt+Right` | Back / Forward |
| `Ctrl+D` | Bookmark active page |
| `Ctrl+H` / `Ctrl+,` | Open History / Settings tab |
| `Ctrl+J` | Toggle Downloads panel |
| `Ctrl+Shift+H` | Open configured homepage |
| `Ctrl+Shift+Y` | Toggle Backspace AI sidebar |
| `Ctrl++` / `Ctrl+-` / `Ctrl+0` | Zoom in / out / reset |
| `F11` | Toggle fullscreen |

---

## Screenshots

> Placeholders — add screenshots to `docs/screenshots/` after packaging.

- `docs/screenshots/new-tab.png` — New Tab page (Stone + Tangerine)
- `docs/screenshots/ai-sidebar.png` — Backspace AI summarizing a web page
- `docs/screenshots/private-tab.png` — Stealth Private / Incognito tab
- `docs/screenshots/themes.png` — Catppuccin Mocha & Rosé Pine settings

---

## Download

Prebuilt Windows installers are published on [GitHub Releases](https://github.com/deepak-manuja/Backspace/releases):

- **Installer (NSIS):** `Backspace-Setup-0.1.0.exe` (custom install folder, Desktop & Start Menu shortcuts)
- **Portable:** `Backspace-Portable-0.1.0.exe` (no installation required)

*(Code signing and auto-update are not enabled yet, so Windows SmartScreen may prompt on first launch.)*

---

## Tech Stack

- **Desktop Runtime:** Electron 45 (`WebContentsView`, `safeStorage`, `nativeTheme`)
- **Build & Packaging:** `electron-vite` 6, Vite 6, `electron-builder` 26
- **UI:** React 18, Tailwind CSS v4 (class dark mode + CSS custom-property theme tokens), Zustand 5
- **Database:** SQLite via `better-sqlite3` v13 (N-API prebuilds, unpacked from `app.asar`)
- **AI Provider:** Groq Chat Completions API (OpenAI-compatible SSE streaming via native `fetch`)

---

## Architecture

```text
+-----------------------------------------------------------------------+
|                         ELECTRON MAIN PROCESS                         |
|                                                                       |
|  index.js (single-instance lock, window state, logger, IPC handlers)  |
|    |-- TabManager (WebContentsViews, bounds sync, incognito session)  |
|    |-- shortcuts.js (single CommandOrControl table via                |
|    |                 before-input-event on chrome + every tab)        |
|    |-- settings.js  (userData/settings.json, atomic write + validate) |
|    |-- newtab-store.js (userData/newtab.json, atomic write)           |
|    |-- downloads.js (will-download, sanitize, throttle ~4/s)          |
|    |-- db/          (better-sqlite3: userData/backspace.db)           |
|    |     |-- history.js   (parameterized UPSERT/search/delete/clear)  |
|    |     +-- bookmarks.js (parameterized CRUD transactions)           |
|    +-- ai/          (main-process ONLY)                               |
|          |-- config.js (single GROQ_MODEL constant + limits + rules)  |
|          |-- keys.js   (safeStorage encrypted groq-key.enc / env var) |
|          |-- groq.js   (SSE fetch + AbortController, no tools)        |
|          +-- service.js (prompt-injection delimiters + validation)    |
+----------------------------------+------------------------------------+
                                   |
                       IPC (whitelisted channels)
                                   |
+----------------------------------v------------------------------------+
|                      PRELOAD BRIDGE (sandboxed)                       |
|  contextBridge.exposeInMainWorld('api', { ...explicit methods... })   |
+----------------------------------+------------------------------------+
                                   |
+----------------------------------v------------------------------------+
|                   RENDERER PROCESS (React + Vite)                     |
|  Strict production CSP, no Node.js access, no direct DB/API access    |
|                                                                       |
|  Zustand Store (useBrowserStore)                                      |
|    tabs | activeTabId | bookmarks | settings | newTab | downloads     |
|    openOverlayIds | isAiSidebarOpen | chatsByTab                      |
|                                                                       |
|  UI & Hooks                                                           |
|    TabStrip / Tab / Toolbar / AddressBar / BookmarkButton / MainMenu  |
|    BookmarksBar / DownloadsPanel / AiSidebar / SafeMarkdown           |
|    PageArea (useBounds -> ResizeObserver)                             |
|      +-- Internal routes: NewTabPage | HistoryPage | SettingsPage     |
|    Hooks: useBounds | useHistory | useSettings | useOverlayOpen |     |
|           useStreamingChat                                            |
+-----------------------------------------------------------------------+
```

### Key Runtime Rules
- **Main is the source of truth:** React never mutates tabs, bookmarks, settings, or downloads optimistically; main pushes authoritative snapshots over IPC.
- **Native view layering:** Only the active tab's `WebContentsView` is attached. `useBounds` (`ResizeObserver`) keeps it aligned to `PageArea`, and `useOverlayOpen` hides it while dropdowns or popovers are open.
- **Internal routes:** `backspace://newtab`, `backspace://history`, and `backspace://settings` detach the `WebContentsView` so React renders them cleanly inside `PageArea`.

---

## Security Design

- **`contextIsolation: true` & `sandbox: true` & `nodeIntegration: false`** on both the chrome window and every tab's `WebContentsView`.
- **Strict whitelisted IPC:** Preload exposes explicit `window.api.*` methods using shared constants from `ipc-channels.js`; raw `IpcRendererEvent` objects never leak into React.
- **Validated IPC arguments:** Every handler verifies `event.sender === mainWindow.webContents`, validates types/IDs/bounds/URL schemes (`http:`/`https:` only), and rejects arbitrary filesystem paths on download open (`downloads:open` looks up completed records by numeric ID in main).
- **Encrypted API key:** The Groq API key is encrypted with Electron `safeStorage` (`userData/groq-key.enc`, or `GROQ_API_KEY` env var in dev). The key never leaves the main process.
- **AI prompt-injection defense:** Untrusted webpage text is extracted in main (active tab only, truncated to `12,000` chars), stripped of embedded `</page_content>` tags, and delimited inside `<page_content>...</page_content>` under a system prompt instructing the model to treat it strictly as passive data. The AI has **zero tools** (cannot navigate, click, read other tabs, or access files).
- **Safe Markdown rendering:** `SafeMarkdown.jsx` builds React elements directly with zero `dangerouslySetInnerHTML`, treats raw HTML as escaped text, never auto-loads images, and opens validated `http(s)` links only on user click in a new tab.
- **Production CSP:** Production builds inject a strict `<meta http-equiv="Content-Security-Policy">` allowing only `'self'` scripts and connections (no remote scripts).
- **Parameterized SQL:** All SQLite queries use bound parameters (`?`) and escaped `LIKE` wildcards.

---

## Project Structure

```text
.
├── README.md
└── apps/desktop/
    ├── build/
    │   └── icon.ico                 # Multi-size Windows icon (16–256 px)
    ├── electron-builder.yml         # NSIS + portable packaging config
    ├── electron.vite.config.mjs     # Build config + external SQLite + prod CSP
    ├── package.json
    └── src/
        ├── main/
        │   ├── index.js             # Entry, single-instance lock, IPC, window
        │   ├── tab-manager.js       # Tabs, WebContentsView, incognito, extraction
        │   ├── shortcuts.js         # Unified CommandOrControl shortcuts table
        │   ├── settings.js          # Atomic validated settings.json
        │   ├── newtab-store.js      # Atomic validated newtab.json
        │   ├── window-state.js      # Persistent bounds + off-screen guard
        │   ├── logger.js            # userData/logs/backspace.log + crash dialog
        │   ├── downloads.js         # will-download manager & safe file open
        │   ├── db/                  # SQLite (index.js, history.js, bookmarks.js)
        │   └── ai/                  # Groq streaming, safeStorage keys, prompts
        ├── preload/
        │   └── index.js             # Sandboxed contextBridge whitelist
        └── renderer/
            ├── index.html
            ├── index.css            # Design tokens, palettes, accents, scrollbars
            ├── main.jsx
            ├── App.jsx
            ├── components/          # Chrome, menus, NewTab, History, Settings, AI
            ├── hooks/               # useBounds, useHistory, useSettings, etc.
            ├── lib/                 # brand.js, url.js, themes.js, ipc-channels.js
            └── store/               # useBrowserStore.js (Zustand slices)
```

---

## Run from Source

Requires **Node.js >= 20** (Windows 10/11 recommended for packaging).

```powershell
cd apps/desktop
npm install
npm run dev
```

To configure the AI sidebar during development, either save your key inside **Settings → Backspace AI** or set the environment variable before launching:

```powershell
$env:GROQ_API_KEY="gsk_your_key_here"
npm run dev
```

---

## Build the Installer

From `apps/desktop`:

```powershell
npm run build:win
```

Output lands in `apps/desktop/dist/` (gitignored):
- `apps/desktop/dist/Backspace-Setup-0.1.0.exe` — NSIS installer
- `apps/desktop/dist/Backspace-Portable-0.1.0.exe` — standalone portable executable
- `apps/desktop/dist/win-unpacked/` — unpacked application directory

To replace the app/installer icon, overwrite `apps/desktop/build/icon.ico` with a multi-size `.ico` (16–256 px) and re-run `npm run build:win`.

---

## Roadmap

- Android companion app
- Encrypted self-hostable sync server (bookmarks, settings, history)
- Browser extensions support

---

## License

MIT — Copyright (c) 2026 [Deepak Manuja](https://github.com/deepak-manuja)
