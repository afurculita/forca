// Forca fork: a small ✦ Ask over text selected in the reading view (fleet/plans/reading-mode.md,
// step 3). It opens the page's tab chat with the selection attached. It hides while the mouse
// drags, when the selection leaves the view, and when the chat is off in Settings.
import { Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { askAboutSelection } from '../tab-chat/tab-chat-selection'
import { useTabChat } from '../tab-chat/tab-chat-store'

type Spot = { left: number; top: number }

const GAP = 8
const BUTTON_HEIGHT = 28
const EDGE = 40

/** Where the button goes: centred above the selection, or under it near the view's top. */
function selectionSpot(pageId: string): Spot | null {
  const selection = window.getSelection()
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
    return null
  }
  const range = selection.getRangeAt(0)
  const node = range.commonAncestorContainer
  const element = node instanceof Element ? node : node.parentElement
  const view = element?.closest<HTMLElement>('[data-reading-view]')
  if (view?.dataset.readingPage !== pageId || !selection.toString().trim()) {
    return null
  }
  const rect = range.getBoundingClientRect()
  const box = (view.querySelector('[data-reading-scroller]') ?? view).getBoundingClientRect()
  if (rect.bottom < box.top || rect.top > box.bottom) {
    return null
  }
  const above = rect.top - GAP - BUTTON_HEIGHT
  const top = above >= box.top ? above : Math.min(rect.bottom + GAP, box.bottom - BUTTON_HEIGHT)
  const left = Math.min(Math.max(rect.left + rect.width / 2, box.left + EDGE), box.right - EDGE)
  return { left, top }
}

export function ReadingAskSelection({
  worktreeId,
  groupId,
  pageId
}: {
  worktreeId: string
  groupId: string
  pageId: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const enabled = useTabChat((s) => s.enabled)
  const [spot, setSpot] = useState<Spot | null>(null)

  useEffect(() => {
    if (!enabled) {
      setSpot(null)
      return
    }
    let frame = 0
    let dragging = false
    const measure = (): void => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setSpot(dragging ? null : selectionSpot(pageId)))
    }
    const down = (event: PointerEvent): void => {
      const target = event.target instanceof Element ? event.target : null
      dragging = !target?.closest('[data-reading-ask]')
    }
    const up = (): void => {
      dragging = false
      measure()
    }
    document.addEventListener('selectionchange', measure)
    document.addEventListener('pointerdown', down, true)
    document.addEventListener('pointerup', up, true)
    document.addEventListener('scroll', measure, true)
    window.addEventListener('resize', measure)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('selectionchange', measure)
      document.removeEventListener('pointerdown', down, true)
      document.removeEventListener('pointerup', up, true)
      document.removeEventListener('scroll', measure, true)
      window.removeEventListener('resize', measure)
    }
  }, [enabled, pageId])

  if (!spot) {
    return null
  }
  const label = t('fleet.reading.askSelection', 'Ask about the selection')
  return createPortal(
    <div
      data-reading-ask=""
      className="fixed z-50 -translate-x-1/2 rounded-md shadow-floating"
      style={{ left: spot.left, top: spot.top }}
    >
      <Button
        type="button"
        size="xs"
        variant="outline"
        aria-label={label}
        title={label}
        // Keep the selection: a press would clear it before the chat reads it.
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          if (askAboutSelection({ worktreeId, groupId })) {
            setSpot(null)
          }
        }}
      >
        <Sparkles aria-hidden className="size-3.5" />
        {t('fleet.tabChat.ask', 'Ask')}
      </Button>
    </div>,
    document.body
  )
}
