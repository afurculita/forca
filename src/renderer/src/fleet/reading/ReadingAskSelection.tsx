// Forca fork: a small bar over text selected in the reading view. ✦ Ask (fleet/plans/reading-mode.md,
// step 3) opens the page's tab chat with the selection attached; it hides when the chat is off in
// Settings. "Check on Wikipedia" (fleet/plans/wikipedia.md, step 4) checks the selected claim.
// The bar hides while the mouse drags, when the selection leaves the view, and while a check's
// card is open.
import { SearchCheck, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { CLAIM_MIN_CHARS } from '../../../../shared/fleet/reading/reading-claim'
import { askAboutSelection } from '../tab-chat/tab-chat-selection'
import { useTabChat } from '../tab-chat/tab-chat-store'
import { followReadingLink } from './reading-actions'
import { claimLang, startClaimCheck, useClaimCheck } from './reading-claim-client'
import { useReading } from './reading-store'

type Spot = { left: number; top: number; bottom: number; text: string }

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
  const text = selection.toString().replace(/\s+/g, ' ').trim()
  return { left, top, bottom: rect.bottom, text }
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
  const article = useReading((s) => s.open[pageId])
  const [spot, setSpot] = useState<Spot | null>(null)

  useEffect(() => {
    let frame = 0
    let dragging = false
    const measure = (): void => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const checking = useClaimCheck.getState().check?.pageId === pageId
        setSpot(dragging || checking ? null : selectionSpot(pageId))
      })
    }
    const down = (event: PointerEvent): void => {
      const target = event.target instanceof Element ? event.target : null
      dragging = !target?.closest('[data-reading-selection-bar]')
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
  }, [pageId])

  const canCheck = spot !== null && spot.text.length >= CLAIM_MIN_CHARS && article !== undefined
  if (!spot || (!enabled && !canCheck)) {
    return null
  }
  const label = t('fleet.reading.askSelection', 'Ask about the selection')
  const check = (): void => {
    if (!article) {
      return
    }
    setSpot(null)
    startClaimCheck({
      host: 'reading',
      pageId,
      claim: spot.text,
      at: { x: spot.left - 120, y: spot.bottom },
      open: (href) => followReadingLink(pageId, href),
      lang: claimLang(article.url, article.lang)
    })
  }
  return createPortal(
    <div
      data-reading-selection-bar=""
      className="fixed z-50 flex -translate-x-1/2 gap-1"
      style={{ left: spot.left, top: spot.top }}
    >
      {enabled ? (
        <AskButton
          label={label}
          onAsk={() => {
            if (askAboutSelection({ worktreeId, groupId })) {
              setSpot(null)
            }
          }}
        />
      ) : null}
      {canCheck ? (
        <div className="rounded-md shadow-floating">
          <Button
            type="button"
            size="xs"
            variant="outline"
            data-reading-claim-chip=""
            onMouseDown={(event) => event.preventDefault()}
            onClick={check}
          >
            <SearchCheck aria-hidden className="size-3.5" />
            {t('fleet.reading.claim.title', 'Check on Wikipedia')}
          </Button>
        </div>
      ) : null}
    </div>,
    document.body
  )
}

function AskButton({ label, onAsk }: { label: string; onAsk: () => void }): React.JSX.Element {
  const t = useTranslate()
  return (
    <div data-reading-ask="" className="rounded-md shadow-floating">
      <Button
        type="button"
        size="xs"
        variant="outline"
        aria-label={label}
        title={label}
        // Keep the selection: a press would clear it before the chat reads it.
        onMouseDown={(event) => event.preventDefault()}
        onClick={onAsk}
      >
        <Sparkles aria-hidden className="size-3.5" />
        {t('fleet.tabChat.ask', 'Ask')}
      </Button>
    </div>
  )
}
