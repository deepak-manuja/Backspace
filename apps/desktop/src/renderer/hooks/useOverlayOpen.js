import { useEffect, useId } from 'react'
import { useBrowserStore } from '../store/useBrowserStore.js'

// Registers an open overlay (dropdown, menu, or panel) so main temporarily hides
// the native WebContentsView, which otherwise paints on top of React DOM.
export function useOverlayOpen(isOpen) {
  const id = useId()
  const setOverlayOpen = useBrowserStore((state) => state.setOverlayOpen)

  useEffect(() => {
    if (!isOpen) return undefined
    setOverlayOpen(id, true)
    return () => setOverlayOpen(id, false)
  }, [id, isOpen, setOverlayOpen])
}
