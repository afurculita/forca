// Forca fork: the mini player window over all apps (fleet/plans/media-player.md, step 4). Video:
// a controls bar under Chromium's video window. Sound only: a pill near the top of the screen.
// Everything it shows comes from the main window; every button goes back to it.
import type React from 'react'
import { useEffect, useState } from 'react'
import type {
  MiniPlayerCommand,
  MiniPlayerState
} from '../../../../shared/fleet/mini-player/mini-player'
import { miniKeyCommand } from './mini-player-keys'
import { useMiniDrag } from './use-mini-drag'
import { MiniSoundPill, MiniVideoBar } from './MiniPlayerParts'

function send(command: MiniPlayerCommand): void {
  window.api.fleet?.miniPlayer.command(command)
}

function useMiniState(): MiniPlayerState | null {
  const [value, setValue] = useState<MiniPlayerState | null>(null)
  useEffect(() => {
    const api = window.api.fleet?.miniPlayer
    if (!api) {
      return
    }
    void api.getState().then(setValue)
    return api.onState(setValue)
  }, [])
  return value
}

export function MiniPlayerApp(): React.JSX.Element | null {
  const state = useMiniState()
  const [menuOpen, setMenuOpen] = useState(false)
  useMiniDrag()

  useEffect(() => {
    if (!state) {
      return
    }
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && menuOpen) {
        setMenuOpen(false)
        return
      }
      const command = miniKeyCommand(event, state)
      if (command) {
        event.preventDefault()
        send(command)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [state, menuOpen])

  if (!state) {
    return null
  }
  // Main reads the page every second; the time line's transition fills the gap between reads.
  const time = state.time
  return state.mode === 'video' ? (
    <MiniVideoBar
      state={state}
      time={time}
      send={send}
      menuOpen={menuOpen}
      setMenuOpen={setMenuOpen}
    />
  ) : (
    <MiniSoundPill state={state} send={send} />
  )
}
