// Single source of truth for all Backspace keyboard shortcuts.
export const SHORTCUTS = Object.freeze([
  { accelerator: 'CommandOrControl+T', action: 'new-tab' },
  { accelerator: 'CommandOrControl+Shift+N', action: 'new-incognito-tab' },
  { accelerator: 'CommandOrControl+W', action: 'close-tab' },
  { accelerator: 'CommandOrControl+Tab', action: 'next-tab' },
  { accelerator: 'CommandOrControl+Shift+Tab', action: 'prev-tab' },
  { accelerator: 'CommandOrControl+1', action: 'tab-1' },
  { accelerator: 'CommandOrControl+2', action: 'tab-2' },
  { accelerator: 'CommandOrControl+3', action: 'tab-3' },
  { accelerator: 'CommandOrControl+4', action: 'tab-4' },
  { accelerator: 'CommandOrControl+5', action: 'tab-5' },
  { accelerator: 'CommandOrControl+6', action: 'tab-6' },
  { accelerator: 'CommandOrControl+7', action: 'tab-7' },
  { accelerator: 'CommandOrControl+8', action: 'tab-8' },
  { accelerator: 'CommandOrControl+9', action: 'tab-last' },
  { accelerator: 'CommandOrControl+L', action: 'focus-address-bar' },
  { accelerator: 'CommandOrControl+R', action: 'reload' },
  { accelerator: 'F5', action: 'reload' },
  { accelerator: 'CommandOrControl+Shift+R', action: 'hard-reload' },
  { accelerator: 'Alt+Left', action: 'go-back' },
  { accelerator: 'Alt+Right', action: 'go-forward' },
  { accelerator: 'CommandOrControl+D', action: 'toggle-bookmark' },
  { accelerator: 'CommandOrControl+H', action: 'open-history' },
  { accelerator: 'CommandOrControl+J', action: 'toggle-downloads' },
  { accelerator: 'CommandOrControl+,', action: 'open-settings' },
  { accelerator: 'CommandOrControl+Shift+H', action: 'open-homepage' },
  { accelerator: 'CommandOrControl+Shift+Y', action: 'toggle-ai-sidebar' },
  { accelerator: 'CommandOrControl+Plus', action: 'zoom-in' },
  { accelerator: 'CommandOrControl+=', action: 'zoom-in' },
  { accelerator: 'CommandOrControl+-', action: 'zoom-out' },
  { accelerator: 'CommandOrControl+0', action: 'zoom-reset' },
  { accelerator: 'F11', action: 'toggle-fullscreen' }
])

const KEY_ALIASES = {
  left: 'arrowleft',
  right: 'arrowright',
  plus: '+'
}

function parseAccelerator(accelerator) {
  const parts = accelerator.split('+')
  const rawKey = parts.pop()
  const modifiers = new Set(parts.map((part) => part.toLowerCase()))
  const normalizedKey = rawKey.toLowerCase()

  return {
    cmdOrCtrl: modifiers.has('commandorcontrol'),
    shift: modifiers.has('shift'),
    alt: modifiers.has('alt'),
    key: KEY_ALIASES[normalizedKey] ?? normalizedKey,
    // "+" arrives with Shift=true on US main keyboards and Shift=false on numpads.
    ignoreShift: normalizedKey === 'plus'
  }
}

const PARSED_SHORTCUTS = SHORTCUTS.map((entry) => ({
  ...entry,
  parsed: parseAccelerator(entry.accelerator)
}))

export function matchShortcut(input, platform = process.platform) {
  if (input.type !== 'keyDown') return null

  const isMac = platform === 'darwin'
  const hasPrimary = isMac ? input.meta && !input.control : input.control && !input.meta
  const hasOtherPrimary = isMac ? input.control : input.meta
  if (hasOtherPrimary) return null

  const inputKey = input.key.toLowerCase()

  for (const entry of PARSED_SHORTCUTS) {
    const { parsed } = entry
    if (parsed.cmdOrCtrl !== hasPrimary) continue
    if (parsed.alt !== Boolean(input.alt)) continue
    if (!parsed.ignoreShift && parsed.shift !== Boolean(input.shift)) continue
    if (parsed.key === inputKey) {
      return entry.action
    }
  }

  return null
}

const ACTION_HANDLERS = {
  'new-tab': (tm) => tm.createTab(),
  'new-incognito-tab': (tm) => tm.createIncognitoTab(),
  'close-tab': (tm) => tm.closeActiveTab(),
  'next-tab': (tm) => tm.switchRelative(1),
  'prev-tab': (tm) => tm.switchRelative(-1),
  'tab-1': (tm) => tm.switchToIndex(0),
  'tab-2': (tm) => tm.switchToIndex(1),
  'tab-3': (tm) => tm.switchToIndex(2),
  'tab-4': (tm) => tm.switchToIndex(3),
  'tab-5': (tm) => tm.switchToIndex(4),
  'tab-6': (tm) => tm.switchToIndex(5),
  'tab-7': (tm) => tm.switchToIndex(6),
  'tab-8': (tm) => tm.switchToIndex(7),
  'tab-last': (tm) => tm.switchToLast(),
  'focus-address-bar': (tm) => tm.focusAddressBar(),
  reload: (tm) => tm.reload(),
  'hard-reload': (tm) => tm.hardReload(),
  'go-back': (tm) => tm.goBack(),
  'go-forward': (tm) => tm.goForward(),
  'toggle-bookmark': (tm) => tm.toggleActiveBookmark(),
  'open-history': (tm) => tm.openHistoryTab(),
  'toggle-downloads': (tm) => tm.toggleDownloadsPanel(),
  'open-settings': (tm) => tm.openSettingsTab(),
  'open-homepage': (tm) => tm.openHomepage(),
  'toggle-ai-sidebar': (tm) => tm.toggleAiSidebar(),
  'zoom-in': (tm) => tm.zoomIn(),
  'zoom-out': (tm) => tm.zoomOut(),
  'zoom-reset': (tm) => tm.zoomReset(),
  'toggle-fullscreen': (tm) => tm.toggleFullscreen()
}

export function runShortcutAction(action, tabManager) {
  if (typeof action !== 'string' || !Object.hasOwn(ACTION_HANDLERS, action)) {
    return false
  }
  ACTION_HANDLERS[action](tabManager)
  return true
}

// Registers all shortcuts directly on a WebContents so they work whether
// keyboard focus is inside a webpage view or in the browser chrome.
export function registerShortcuts(webContents, tabManager) {
  webContents.on('before-input-event', (event, input) => {
    const action = matchShortcut(input)
    if (!action) return

    if (runShortcutAction(action, tabManager)) {
      event.preventDefault()
    }
  })
}
