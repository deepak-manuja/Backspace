// Shared theme preset metadata (plain JS with no Electron or React imports).
export const PALETTES = Object.freeze({
  stone: {
    label: 'Stone',
    description: 'Warm neutral paper & deep charcoal.',
    light: { frame: '#e8e5df', chrome: '#f4f2ee', surface: '#ffffff', text: '#1c1917', symbol: '#44403c' },
    dark: { frame: '#111110', chrome: '#191917', surface: '#141413', text: '#f5f3ef', symbol: '#e7e5e4' }
  },
  catppuccin: {
    label: 'Catppuccin',
    description: 'Latte light & Mocha dark pastel craft.',
    light: { frame: '#dce0e8', chrome: '#e6e9ef', surface: '#eff1f5', text: '#4c4f69', symbol: '#4c4f69' },
    dark: { frame: '#11111b', chrome: '#181825', surface: '#1e1e2e', text: '#cdd6f4', symbol: '#cdd6f4' }
  },
  'rose-pine': {
    label: 'Rosé Pine',
    description: 'Warm Dawn light & calm Moon dark.',
    light: { frame: '#ede4d9', chrome: '#f2e9e1', surface: '#faf4ed', text: '#575279', symbol: '#575279' },
    dark: { frame: '#191724', chrome: '#21202e', surface: '#232136', text: '#e0def4', symbol: '#e0def4' }
  }
})

export const ACCENTS = Object.freeze({
  tangerine: { label: 'Tangerine', light: '#ea580c', dark: '#fb923c' },
  amber: { label: 'Amber', light: '#d97706', dark: '#fbbf24' },
  emerald: { label: 'Emerald', light: '#059669', dark: '#34d399' },
  teal: { label: 'Teal', light: '#0d9488', dark: '#2dd4bf' },
  cobalt: { label: 'Cobalt', light: '#2563eb', dark: '#60a5fa' },
  rose: { label: 'Rose', light: '#e11d48', dark: '#fb7185' },
  peach: { label: 'Peach', light: '#f97316', dark: '#fab387' },
  plum: { label: 'Plum', light: '#9333ea', dark: '#c084fc' }
})

export const DEFAULT_PALETTE = 'stone'
export const DEFAULT_ACCENT = 'tangerine'

export const INCOGNITO_TITLEBAR = Object.freeze({
  color: '#0e0e10',
  symbolColor: '#d4d4d8'
})

export function getTitleBarColors(palette, isDark, isIncognito = false) {
  if (isIncognito) return INCOGNITO_TITLEBAR
  const preset = PALETTES[palette] ?? PALETTES[DEFAULT_PALETTE]
  const mode = isDark ? preset.dark : preset.light
  return { color: mode.frame, symbolColor: mode.symbol }
}
