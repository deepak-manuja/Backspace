// Shared IPC channel names (plain JS with no Electron or React imports).
export const IPC = {
  VIEW_SET_BOUNDS: 'view:set-bounds',
  VIEW_SET_OVERLAY_OPEN: 'view:set-overlay-open',

  TABS_CREATE: 'tabs:create',
  TABS_CLOSE: 'tabs:close',
  TABS_SWITCH: 'tabs:switch',
  TABS_GET_STATE: 'tabs:get-state',
  TABS_STATE: 'tabs:state',

  NAV_GO: 'nav:go',
  NAV_BACK: 'nav:back',
  NAV_FORWARD: 'nav:forward',
  NAV_RELOAD: 'nav:reload',
  NAV_STOP: 'nav:stop',
  ADDRESS_BAR_FOCUS: 'ui:focus-address-bar',
  SHORTCUT_RUN_ACTION: 'shortcut:run-action',

  HISTORY_SEARCH: 'history:search',
  HISTORY_DELETE: 'history:delete',
  HISTORY_CLEAR: 'history:clear',

  BOOKMARKS_LIST: 'bookmarks:list',
  BOOKMARKS_TOGGLE: 'bookmarks:toggle',
  BOOKMARKS_IS_BOOKMARKED: 'bookmarks:isBookmarked',
  BOOKMARKS_DELETE: 'bookmarks:delete',
  BOOKMARKS_CHANGED: 'bookmarks:changed',

  SETTINGS_GET: 'settings:get',
  SETTINGS_SET: 'settings:set',
  SETTINGS_CHANGED: 'settings:changed',

  DOWNLOADS_LIST: 'downloads:list',
  DOWNLOADS_CANCEL: 'downloads:cancel',
  DOWNLOADS_OPEN: 'downloads:open',
  DOWNLOADS_SHOW_IN_FOLDER: 'downloads:show-in-folder',
  DOWNLOADS_REMOVE: 'downloads:remove',
  DOWNLOADS_CHANGED: 'downloads:changed',
  DOWNLOADS_TOGGLE_PANEL: 'ui:toggle-downloads',

  AI_TOGGLE_SIDEBAR: 'ui:toggle-ai-sidebar',
  AI_KEY_STATUS: 'ai:key-status',
  AI_KEY_SET: 'ai:key-set',
  AI_KEY_REMOVE: 'ai:key-remove',
  AI_CHAT: 'ai:chat',
  AI_CANCEL: 'ai:cancel',
  AI_CHUNK: 'ai:chunk',
  AI_DONE: 'ai:done',
  AI_ERROR: 'ai:error',

  NEWTAB_GET: 'newtab:get',
  NEWTAB_SET: 'newtab:set',
  NEWTAB_CHANGED: 'newtab:changed',

  UPDATE_GET_STATE: 'update:get-state',
  UPDATE_CHECK: 'update:check',
  UPDATE_INSTALL: 'update:install',
  UPDATE_STATE: 'update:state'
}
