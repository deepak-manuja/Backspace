import { useEffect, useRef } from 'react'

// Observes a DOM element's pixel bounds and reports integer DIP coordinates
// to the main process so the WebContentsView stays aligned over it.
export function useBounds() {
  const ref = useRef(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return

    let lastBounds = null

    const reportBounds = () => {
      const rect = element.getBoundingClientRect()
      const x = Math.max(0, Math.round(rect.left))
      const y = Math.max(0, Math.round(rect.top))
      // Derive width/height from rounded edges to avoid 1px gaps or overflow.
      const width = Math.max(0, Math.round(rect.right) - x)
      const height = Math.max(0, Math.round(rect.bottom) - y)

      if (
        lastBounds &&
        lastBounds.x === x &&
        lastBounds.y === y &&
        lastBounds.width === width &&
        lastBounds.height === height
      ) {
        return
      }

      lastBounds = { x, y, width, height }
      window.api.setBounds(lastBounds)
    }

    reportBounds()

    const observer = new ResizeObserver(reportBounds)
    observer.observe(element)
    window.addEventListener('resize', reportBounds)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', reportBounds)
    }
  }, [])

  return ref
}
