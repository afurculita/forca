import React from 'react'
import { useAppStore } from '@/store/index'
import { useFleetPins } from '../browser/new-tab/pins-store'

/** Favorites: the browser pins shown in every project, as small tiles. A click opens the page here. */
export function SpaceFavorites(): React.JSX.Element | null {
  const pins = useFleetPins((state) => state.pins)
  const everywhere = pins.filter((pin) => pin.scope === null).slice(0, 8)
  if (everywhere.length === 0) {
    return null
  }
  const open = (url: string): void => {
    const state = useAppStore.getState()
    if (state.activeWorktreeId) {
      state.createBrowserTab(state.activeWorktreeId, url, { activate: true })
    }
  }
  return (
    <div data-forca-space-favorites className="grid grid-cols-4 gap-1 px-1 pt-2">
      {everywhere.map((pin) => (
        <button
          key={pin.id}
          type="button"
          title={pin.url}
          onClick={() => open(pin.url)}
          className="h-8 min-w-0 truncate rounded-md bg-foreground/[0.06] px-1.5 text-[11px] text-foreground/85 hover:bg-foreground/10"
        >
          {pin.name}
        </button>
      ))}
    </div>
  )
}
