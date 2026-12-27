// Forca fork (fleet/plans/start-box-results.md, step 1): the layer over the sidebar where the open
// Start box draws its own list. It sits exactly on the box; once something is typed it reaches
// down to the bottom of the sidebar, so the results cover the tree. The focused pane's tab bar
// draws its search field and results into the slot here; the line under them says where a pick
// lands. ⌘J in the command box draws the same card wide over the main pane (command-box.md, step
// 5): only its place changes, so nothing remounts and the text, pills and focus stay.
import React, { Suspense, lazy, useCallback, useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { GitBranch, Maximize2, Minimize2, X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import {
  noteStartBoxPick,
  setStartBoxListSlot,
  setStartBoxWide,
  startBoxNewRoom,
  useStartBox
} from './start-box-store'
import { START_BOX_LIST_ATTR } from './start-box-keys'
import { setStartBoxInChild, useStartBoxChild } from './start-box-child'
import { CommandBoxSigilLine } from '../command-box/CommandBoxSigilLine'
import { useCommandBoxEntry } from '../command-box/command-box-entry-row'
import { widePlace, type Rect } from '../command-box/command-box-wide-place'

// Why: the chat composer pulls the skill catalog; keep it off the boot graph but load it right after.
const loadComposer = () => import('../command-box/CommandBoxComposer')
const CommandBoxComposer = lazy(() =>
  loadComposer().then((m) => ({ default: m.CommandBoxComposer }))
)
if (typeof window !== 'undefined') {
  window.setTimeout(() => void loadComposer(), 0)
}

/**
 * Both on the window: in the sidebar, on the box; wide, centred over the main pane. The card is drawn
 * on the page body, not inside the sidebar, which clips what reaches past its edge. One container
 * for both, so the wide switch moves the card without remounting it.
 */
type Place = Rect & { wide: Rect }

// The card: the box it covers while empty, and the box with its results and foot line once typed.
const CARD_CLASS =
  'fixed z-40 flex flex-col overflow-hidden border border-foreground/25 bg-popover text-[12.5px] text-popover-foreground ring-2 ring-ring/30'

// The tab bar's search field, restyled as the box it covers, with its results below it.
const SLOT_CLASS = [
  'flex min-h-0 flex-1 flex-col',
  '[&_form]:flex [&_form]:min-h-0 [&_form]:flex-1 [&_form]:flex-col [&_form]:pb-0',
  '[&_.tab-entry-omnibox]:mx-0 [&_.tab-entry-omnibox]:mt-0 [&_.tab-entry-omnibox]:h-[30px] [&_.tab-entry-omnibox]:shrink-0 [&_.tab-entry-omnibox]:px-2.5',
  '[&_.tab-entry-omnibox_input]:h-[30px] [&_.tab-entry-omnibox_input]:text-[12.5px] [&_.tab-entry-omnibox_svg]:size-3.5',
  '[&_#tab-create-entry-results]:min-h-0 [&_#tab-create-entry-results]:flex-1 [&_#tab-create-entry-results]:overflow-y-auto [&_#tab-create-entry-results]:pb-1'
].join(' ')

export function StartBoxListLayer({ where }: { where: string | null }): React.JSX.Element | null {
  const t = useTranslate()
  const typed = useStartBox((state) => state.query.trim() !== '')
  const alt = useStartBox(startBoxNewRoom)
  const wide = useStartBox((state) => state.wide)
  const inChild = useStartBoxChild((state) => state.inChild)
  // With the command box on, a line under the box lists the sigils (fleet/plans/command-box.md).
  const commandBox = useCommandBoxEntry(useStartBox((state) => state.query))
  const [place, setPlace] = useState<Place | null>(null)
  const slotRef = useCallback((node: HTMLDivElement | null) => setStartBoxListSlot(node), [])

  useLayoutEffect(() => {
    const anchor = useStartBox.getState().anchor
    const root = anchor?.closest<HTMLElement>('[data-forca-space-sidebar]')
    if (!anchor || !root) {
      return
    }
    const measure = (): void => {
      const box = anchor.getBoundingClientRect()
      const frame = root.getBoundingClientRect()
      setPlace({
        top: box.top,
        left: box.left,
        width: box.width,
        // The results grow with what they hold, down to the bottom of the sidebar at most.
        room: frame.bottom - box.top - 8,
        wide: widePlace(frame, { width: window.innerWidth, height: window.innerHeight })
      })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    observer.observe(anchor)
    window.addEventListener('resize', measure)
    // The card no longer moves with the sidebar: follow the box when the sidebar scrolls.
    document.addEventListener('scroll', measure, true)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
      document.removeEventListener('scroll', measure, true)
    }
  }, [])

  if (!place) {
    return null
  }
  return createPortal(
    <div
      {...{ [START_BOX_LIST_ATTR]: '' }}
      data-testid="start-box-list"
      data-wide={wide ? '' : undefined}
      className={cn(
        CARD_CLASS,
        wide
          ? 'z-50 rounded-2xl bg-popover/90 text-[13px] shadow-2xl backdrop-blur-xl'
          : typed
            ? 'rounded-xl shadow-lg'
            : 'rounded-[9px] shadow-sm'
      )}
      style={
        wide
          ? {
              top: place.wide.top,
              left: place.wide.left,
              width: place.wide.width,
              maxHeight: place.wide.room
            }
          : {
              top: place.top,
              left: place.left,
              width: place.width,
              maxHeight: typed ? place.room : undefined
            }
      }
    >
      {commandBox && inChild ? (
        // The chat input covers the box and its ×: "in a child" shows here instead.
        <div className="flex h-7 shrink-0 items-center gap-1.5 border-b border-black/10 px-2.5 text-[11.5px] dark:border-white/10">
          <GitBranch className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate">{where}</span>
          <button
            type="button"
            data-testid="sidebar-start-box-child-off"
            aria-label={t('fleet.childWorkspaces.startHere', 'Start it here instead')}
            title={t('fleet.childWorkspaces.startHere', 'Start it here instead')}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setStartBoxInChild(false)}
            className="grid size-4 shrink-0 place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="size-3" />
          </button>
        </div>
      ) : null}
      {commandBox ? (
        <Suspense fallback={null}>
          <CommandBoxComposer />
        </Suspense>
      ) : null}
      <div
        ref={slotRef}
        className={cn(
          SLOT_CLASS,
          // The chat input above is the text field: the plain one stays mounted, out of sight.
          commandBox && '[&_.tab-entry-omnibox]:sr-only! [&_.tab-entry-omnibox]:border-b-0',
          // The empty box shows no results: the tree below stays in view.
          !typed &&
            '[&_#tab-create-entry-results]:hidden [&_.tab-entry-omnibox]:border-b-0 [&_[role=status]]:hidden'
        )}
      />
      {commandBox ? <CommandBoxSigilLine mode={commandBox.query.mode} /> : null}
      {typed ? (
        <div className="flex h-7 shrink-0 items-center gap-1.5 border-t border-black/10 px-2.5 text-[11px] text-muted-foreground dark:border-white/10">
          <span className="min-w-0 flex-1 truncate" data-testid="start-box-list-where">
            {alt
              ? t('fleet.startBox.newRoom', 'Opens in a new room')
              : (where ?? t('fleet.startBox.opensHere', 'Opens in this pane'))}
          </span>
          {commandBox ? (
            <button
              type="button"
              data-testid="command-box-wide-toggle"
              className="grid size-5 shrink-0 place-items-center rounded hover:bg-foreground/10 hover:text-foreground"
              aria-label={
                wide
                  ? t('fleet.commandBox.wide.close', 'Back to the sidebar (Esc)')
                  : t('fleet.commandBox.wide.open', 'Wide box (⌘J)')
              }
              title={
                wide
                  ? t('fleet.commandBox.wide.close', 'Back to the sidebar (Esc)')
                  : t('fleet.commandBox.wide.open', 'Wide box (⌘J)')
              }
              // A click keeps the caret in the message.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => setStartBoxWide(!wide)}
            >
              {wide ? <Minimize2 className="size-3" /> : <Maximize2 className="size-3" />}
            </button>
          ) : null}
          {alt ? null : (
            <button
              type="button"
              className="shrink-0 rounded px-1 hover:bg-foreground/10 hover:text-foreground"
              title={t('fleet.startBox.altHint', 'Hold ⌥ to open it in a new room')}
              onClick={() => {
                // Starts the selected result in a new room, like ⌥Enter.
                const form = useStartBox.getState().listSlot?.querySelector('form')
                noteStartBoxPick({ newRoom: true })
                form?.requestSubmit()
              }}
            >
              {t('fleet.startBox.newRoomButton', '⌥ New room')}
            </button>
          )}
        </div>
      ) : null}
    </div>,
    document.body
  )
}
