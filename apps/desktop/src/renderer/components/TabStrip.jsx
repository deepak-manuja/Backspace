import { useState } from 'react'
import { useBrowserStore } from '../store/useBrowserStore.js'
import Tab from './Tab.jsx'

export default function TabStrip() {
  const tabs = useBrowserStore((state) => state.tabs)
  const activeTabId = useBrowserStore((state) => state.activeTabId)
  const [hoveredTabId, setHoveredTabId] = useState(null)

  return (
    <div
      role="tablist"
      aria-label="Tabs"
      className="app-drag no-scrollbar flex h-[42px] shrink-0 select-none items-center gap-0.5 overflow-x-auto bg-frame pl-2 pr-[144px]"
    >
      {tabs.map((tab, index) => {
        const isActive = tab.id === activeTabId
        const nextTab = tabs[index + 1]
        const showDivider =
          Boolean(nextTab) &&
          !isActive &&
          nextTab.id !== activeTabId &&
          hoveredTabId !== tab.id &&
          hoveredTabId !== nextTab.id

        return (
          <Tab
            key={tab.id}
            tab={tab}
            isActive={isActive}
            showDivider={showDivider}
            onHoverChange={(hovering) => setHoveredTabId(hovering ? tab.id : null)}
            onSelect={() => window.api.switchTab(tab.id)}
            onClose={() => window.api.closeTab(tab.id)}
          />
        )
      })}

      <button
        type="button"
        onClick={() => window.api.createTab()}
        aria-label="New tab"
        title="New tab (Ctrl+T)"
        className="app-no-drag ml-1 flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-hover hover:text-ink active:bg-press"
      >
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-3.5 w-3.5">
          <path strokeLinecap="round" d="M8 3v10M3 8h10" />
        </svg>
      </button>
    </div>
  )
}
