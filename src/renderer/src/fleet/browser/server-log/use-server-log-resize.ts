import { useCallback } from 'react'
import { acquireWebviewsDragPassthrough } from '@/components/browser-pane/host-guest/drag/webview-drag-passthrough'
import { SERVER_LOG_MIN_HEIGHT, setServerLogHeight } from './server-log-state'

// Forca fork (LOCAL-264): drag the server log's top edge to make it taller or shorter.

// The page keeps at least this much height above the log.
const PAGE_MIN_HEIGHT = 120

export function useServerLogResize(
  panel: HTMLElement | null
): (event: React.PointerEvent<HTMLElement>) => void {
  return useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (!panel || event.button !== 0) {
        return
      }
      event.preventDefault()
      const handle = event.currentTarget
      handle.setPointerCapture(event.pointerId)
      // Pages would swallow the drag once the pointer moves over them.
      const release = acquireWebviewsDragPassthrough()
      const startY = event.clientY
      const startHeight = panel.getBoundingClientRect().height
      const room = (panel.parentElement?.getBoundingClientRect().height ?? 0) - PAGE_MIN_HEIGHT
      const heightAt = (clientY: number): number =>
        Math.max(SERVER_LOG_MIN_HEIGHT, Math.min(room, startHeight + startY - clientY))
      const onMove = (move: PointerEvent): void => {
        panel.style.height = `${heightAt(move.clientY)}px`
      }
      const onUp = (up: PointerEvent): void => {
        handle.removeEventListener('pointermove', onMove)
        handle.removeEventListener('pointerup', onUp)
        handle.removeEventListener('pointercancel', onUp)
        release()
        setServerLogHeight(heightAt(up.clientY))
      }
      handle.addEventListener('pointermove', onMove)
      handle.addEventListener('pointerup', onUp)
      handle.addEventListener('pointercancel', onUp)
    },
    [panel]
  )
}
