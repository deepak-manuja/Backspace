import { useCallback } from 'react'
import { useBrowserStore } from '../store/useBrowserStore.js'

// Exposes settings backed by the Zustand slice and persists changes via main IPC.
export function useSettings() {
  const settings = useBrowserStore((state) => state.settings)

  const updateSettings = useCallback((partial) => {
    return window.api.settingsSet(partial)
  }, [])

  return { settings, updateSettings }
}
