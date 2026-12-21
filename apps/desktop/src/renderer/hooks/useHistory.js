import { useCallback, useEffect, useRef, useState } from 'react'

const DEBOUNCE_MS = 200
const DEFAULT_LIMIT = 200

// Manages searching, deleting, and clearing history via window.api.
export function useHistory() {
  const [query, setQuery] = useState('')
  const [items, setItems] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const requestIdRef = useRef(0)
  const isInitialRef = useRef(true)

  useEffect(() => {
    const fetchHistory = () => {
      const requestId = ++requestIdRef.current
      setIsLoading(true)

      window.api
        .historySearch(query, DEFAULT_LIMIT)
        .then((rows) => {
          if (requestIdRef.current === requestId) {
            setItems(Array.isArray(rows) ? rows : [])
            setIsLoading(false)
          }
        })
        .catch(() => {
          if (requestIdRef.current === requestId) {
            setIsLoading(false)
          }
        })
    }

    if (isInitialRef.current) {
      isInitialRef.current = false
      fetchHistory()
      return
    }

    const timeoutId = setTimeout(fetchHistory, DEBOUNCE_MS)
    return () => clearTimeout(timeoutId)
  }, [query])

  const deleteItem = useCallback(async (id) => {
    const result = await window.api.historyDelete(id)
    if (result?.deleted) {
      setItems((prev) => prev.filter((item) => item.id !== id))
    }
  }, [])

  const clearAll = useCallback(async () => {
    await window.api.historyClear()
    setItems([])
  }, [])

  return {
    query,
    setQuery,
    items,
    isLoading,
    deleteItem,
    clearAll
  }
}
