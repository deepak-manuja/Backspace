<div align="center">

<img src="docs/screenshots/new-tab-dark.png" alt="Backspace Browser — Stone & Tangerine New Tab" width="100%" />

<br />

# Backspace

**The browser that reads the page with you.**

A calm, fast, privacy-first Windows browser with a built-in AI assistant, true private browsing, customizable themes, and a focused New Tab workspace.

[![Version](https://img.shields.io/badge/version-0.1.0-ea580c?style=flat-square)](https://github.com/deepak-manuja/Backspace/releases)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20(x64)-181715?style=flat-square)](#download)
[![License](https://img.shields.io/badge/license-MIT-57534e?style=flat-square)](#license)

[Download for Windows](#download) · [What's New in v0.1.0](#release-notes--v010) · [Keyboard Shortcuts](#keyboard-shortcuts) · [Privacy & Safety](#privacy--safety)

</div>

---

## Why Backspace

Most browsers drown you in sidebars you never asked for, noisy popups, and cloud accounts just to keep your tabs organized. **Backspace** cuts the noise — giving you a warm, fast desktop browser where your history stays on your PC and an AI reading companion sits quietly until you press `Ctrl+Shift+Y`.

- **Built-in AI Reading Companion (`Ctrl+Shift+Y`)** — Summarize any article into crisp key points or ask follow-up questions in a side-by-side chat. Every tab keeps its own conversation, and closing a tab clears it.
- **True Private Browsing (`Ctrl+Shift+N`)** — Private tabs run in a completely separate memory-only space with a matte obsidian look. No history is saved, and cookies and site data are wiped the moment your last private tab closes.
- **A New Tab Page Worth Opening** — Live clock, daily focus note, daily tasks checklist with progress tracking, real brand quick links, and your saved bookmark tiles — every section toggleable from **Customize**.
- **Themes With Real Taste** — Switch instantly between **Stone**, **Catppuccin** (Latte & Mocha), and **Rosé Pine** (Dawn & Moon), paired with Light, Dark, or System mode and 8 accent colors.
- **Fast Search & Clean Bookmarks** — Smart address bar suggestions from your bookmarks and history, DuckDuckGo / Google / Bing search switching, one-click star bookmarking (`Ctrl+D`), and a distraction-free History page (`Ctrl+H`).
- **Simple, Safe Downloads (`Ctrl+J`)** — Never overwrites existing files, optional Save As prompt, live progress and speed tracking, cancel, open, and show in folder.

---

## Screenshots

| **Backspace AI Sidebar** | **Rosé Pine Dawn (Light Mode)** |
| :---: | :---: |
| <img src="docs/screenshots/ai-sidebar.png" alt="Backspace AI summarizing an article side by side" width="100%" /> | <img src="docs/screenshots/new-tab-light.png" alt="Backspace New Tab in Rosé Pine Dawn light mode" width="100%" /> |
| *Side-by-side summaries & per-tab Q&A with clean Markdown* | *Warm sunlit light theme with real quick-link logos & bookmarks* |

| **Private / Incognito Tab** | **Themes & Accent Picker** |
| :---: | :---: |
| <img src="docs/screenshots/private-tab.png" alt="Backspace stealth Private browsing tab" width="100%" /> | <img src="docs/screenshots/settings-themes.png" alt="Backspace Catppuccin Mocha settings appearance panel" width="100%" /> |
| *Isolated in-memory browsing in stealth obsidian charcoal* | *Stone, Catppuccin, and Rosé Pine with 8 accent colors* |

---

## Download

**System requirements:** Windows 10 or Windows 11 (64-bit)

Download the latest release from [GitHub Releases](https://github.com/deepak-manuja/Backspace/releases):

| Build | File | Best For |
| --- | --- | --- |
| **Installer (Recommended)** | `Backspace-Setup-0.1.0.exe` | Standard install with custom folder selection, Desktop & Start Menu shortcuts |
| **Portable** | `Backspace-Portable-0.1.0.exe` | Running directly with no installation required |

> **First-launch note:** Code signing is not enabled in v0.1.0, so Windows SmartScreen may show an *"Unknown publisher"* prompt. Click **More info → Run anyway** to launch.

---

## Setting Up Backspace AI

Backspace AI uses your own free [Groq](https://console.groq.com) API key so your usage stays completely under your control.

1. Create an API key in the Groq Console.
2. Press `Ctrl+,` in Backspace to open **Settings**, then select **Backspace AI**.
3. Paste your key and click **Save**. It is encrypted with Windows credential storage and never shown again or shared with websites.

Once saved, open any web page and press `Ctrl+Shift+Y` (or click the sparkle icon in the toolbar) to summarize or ask questions.

---

## Release Notes — v0.1.0

**First public Windows release.**

### Highlights
- Integrated floating-pill tab bar with native Windows minimize, maximize, and close controls that automatically match your active theme and private mode.
- Full tabbed browsing with popups/`target="_blank"` opened as tabs, live loading indicator, zoom controls, fullscreen (`F11`), and single-instance window focusing.
- Persistent window size, position, and maximized state across launches (automatically recentered if a monitor is disconnected).
- True in-memory Private / Incognito tabs (`Ctrl+Shift+N`) with automatic data wipe on close.
- Local history (`Ctrl+H`) grouped by day with instant search, item delete, and confirmed clear-all.
- Bookmarks star (`Ctrl+D`), toggleable Bookmarks Bar, middle-click to open in a new tab, and New Tab bookmark tiles.
- Downloads manager (`Ctrl+J`) with non-overwrite naming, optional Save As prompt, speed/progress view, cancel, open, and show in folder.
- Customizable New Tab page with clock, greeting, daily focus, daily tasks, quick links with brand icons & live favicons, and bookmark tiles.
- Backspace AI sidebar (`Ctrl+Shift+Y`) with streaming summaries, per-tab chat, Stop & Clear controls, truncation notices, and friendly error messages.
- Three full theme palettes (**Stone**, **Catppuccin**, **Rosé Pine**), Light / Dark / System mode, and 8 accent colors.
- Production hardening: DevTools and default menu disabled in packaged builds, strict Content Security Policy, and crash error dialog with logs saved to `%APPDATA%\backspace\logs\backspace.log`.

### Known Limitations
- **Windows only** for v0.1.0 (macOS and Linux builds are planned later).
- **No code signing or auto-update yet** — new versions are installed manually from GitHub Releases.
- **No cloud sync yet** — history, bookmarks, tasks, and settings live locally on your PC.
- **AI requires a Groq API key** and reads text from the active `http://` or `https://` tab only (up to 12,000 characters per page).

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+T` | New tab |
| `Ctrl+Shift+N` | New private tab |
| `Ctrl+W` | Close active tab |
| `Ctrl+Tab` / `Ctrl+Shift+Tab` | Next / Previous tab |
| `Ctrl+1` – `Ctrl+8` / `Ctrl+9` | Switch to tab N / Last tab |
| `Ctrl+L` | Focus and select address bar |
| `Ctrl+R` / `F5` | Reload page |
| `Ctrl+Shift+R` | Hard reload (bypass cache) |
| `Alt+Left` / `Alt+Right` | Back / Forward |
| `Ctrl+D` | Bookmark or unbookmark current page |
| `Ctrl+H` | Open History |
| `Ctrl+J` | Toggle Downloads panel |
| `Ctrl+,` | Open Settings |
| `Ctrl+Shift+H` | Go to Homepage |
| `Ctrl+Shift+Y` | Toggle Backspace AI sidebar |
| `Ctrl++` / `Ctrl+-` / `Ctrl+0` | Zoom in / out / reset |
| `F11` | Toggle full screen |

---

## Privacy & Safety

- **Your data stays on your device.** History, bookmarks, tasks, and settings are stored locally — there is no Backspace account, no telemetry, and no tracking.
- **Private tabs leave no trace.** Browsing in a private tab never writes to your history, and closing the last private tab clears its cookies, storage, and cache.
- **Encrypted API key.** Your Groq key is encrypted using OS credential protection and is never exposed to websites or the browser UI.
- **Protected AI reading.** Backspace AI can only read text from your currently open tab and return text answers. It cannot click buttons, navigate, open other tabs, or access your files, and webpage text is isolated so hidden text on a site cannot hijack the assistant.
- **Safe downloads & links.** Downloads never silently overwrite existing files, only verified completed downloads can be launched from the Downloads panel, and links inside AI responses only open when you click them.

---

## Roadmap

- **Android app** — calm mobile browsing with the same clean aesthetic
- **Optional encrypted sync** — keep bookmarks, settings, and history in sync across devices
- **Extensions support** — extend Backspace with community add-ons
- **Code signing & auto-updates** — seamless silent updates without SmartScreen prompts

---

<details>
<summary><strong>For developers: build from source</strong></summary>

Requires **Node.js 20+**.

```powershell
git clone https://github.com/deepak-manuja/Backspace.git
cd Backspace\apps\desktop
npm install
npm run dev
```

To build the Windows installer and portable `.exe`:

```powershell
npm run build:win
```

Outputs are generated in `apps/desktop/dist/`:
- `Backspace-Setup-0.1.0.exe` (NSIS installer)
- `Backspace-Portable-0.1.0.exe` (portable executable)

To replace the app icon, overwrite `apps/desktop/build/icon.ico` with a multi-size `.ico` (16–256 px) and re-run `npm run build:win`.

</details>

---

## Releasing a new version

1. Bump the `"version"` field in `apps/desktop/package.json` (for example, `0.1.0` → `0.2.0`).
2. Build the Windows release artifacts from `apps/desktop`:

   ```powershell
   npm run build:win
   ```

3. Create a new GitHub Release with the tag `vX.Y.Z` (matching `package.json`, e.g. `v0.2.0`).
4. Upload these three files from `apps/desktop/dist/` to the release:
   - `Backspace-Setup-X.Y.Z.exe`
   - `Backspace-Setup-X.Y.Z.exe.blockmap`
   - `latest.yml`

> Do **not** upload `Backspace-Portable-X.Y.Z.exe` for auto-updates — `electron-updater` only uses the Setup installer, its `.blockmap`, and `latest.yml`.

---

## License

MIT — Designed and built by [Deepak Manuja](https://github.com/deepak-manuja).
