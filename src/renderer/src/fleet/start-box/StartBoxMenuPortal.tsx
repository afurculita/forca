// Forca fork: a pane's "+" menu, opened from the sidebar Start box. The content is the tab bar's
// own, so every search, agent and kind works as it does from "+". It shows either as a menu beside
// the box, or, with the own list on (fleet/plans/start-box-results.md), as the box's own search
// field and results drawn into the sidebar. Opened by a pane's own "+" (a room's strip, a pane
// head), it shows as a menu right under that button.
import React, { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { DropdownMenu, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import {
  closeStartBox,
  restoreStartBoxFocus,
  takeStartBoxBackgroundPick,
  takeStartBoxEscape,
  useStartBox
} from './start-box-store'
import { AgentSetupInlineContext } from './agent-setup-inline'
import { START_BOX_LIST_ATTR, watchStartBoxKeys } from './start-box-keys'
import { restoreStartBoxSearch } from './start-box-search-restore'
import { useCommandBoxComposer } from '../command-box/command-box-composer-store'

export function StartBoxMenuPortal({
  groupId,
  menuOpen,
  setMenuOpen,
  onListClosed,
  onBackgroundPick,
  list,
  children
}: {
  groupId: string | undefined
  /** The tab bar's own open state: its menu body mounts only while it is true. */
  menuOpen: boolean
  setMenuOpen: (open: boolean) => void
  /** The own list closed: the tab bar hands focus to what was started (the menu does this itself). */
  onListClosed?: (escape: boolean) => void
  /** ⇧Enter opened something behind the view on screen: the tab bar drops its queued focus. */
  onBackgroundPick?: () => void
  /** The search field and results for the own list; absent for panes that keep the menu. */
  list?: React.ReactNode
  children: React.ReactNode
}): React.JSX.Element | null {
  const anchor = useStartBox((state) => state.anchor)
  const at = useStartBox((state) => state.at)
  const listSlot = useStartBox((state) => state.listSlot)
  // A pane's own "+" shows the menu under itself, never the sidebar list.
  const ownList = useStartBox((state) => state.ownList) && list !== undefined && at === null
  const open = useStartBox((state) => groupId !== undefined && state.groupId === groupId)

  // The menu closes itself after it starts something; the box then closes with it. When the box
  // closes first (⌘T on the empty box), the tab bar's menu closes too, so it never opens at its "+".
  const shownRef = useRef(false)
  useEffect(() => {
    if (!open) {
      if (shownRef.current) {
        if (menuOpen) {
          setMenuOpen(false)
        }
        if (ownList) {
          const escape = takeStartBoxEscape()
          onListClosed?.(escape)
          if (escape) {
            restoreStartBoxFocus()
          }
        }
      }
      shownRef.current = false
      return
    }
    if (menuOpen) {
      shownRef.current = true
    } else if (shownRef.current && takeStartBoxBackgroundPick()) {
      // ⇧Enter: the box stays open with the same text, ready for the next pick.
      onBackgroundPick?.()
      setMenuOpen(true)
      restoreStartBoxSearch()
    } else if (shownRef.current) {
      closeStartBox()
    } else {
      setMenuOpen(true)
    }
  }, [open, menuOpen, setMenuOpen, ownList, onListClosed, onBackgroundPick])

  // Enter, ⌥Enter, ⇧Enter, Esc, → and clicks: one listener set while the box is open.
  useEffect(() => (open ? watchStartBoxKeys() : undefined), [open])

  // The own list has no menu to close it: a press outside the box, or the window losing focus (a
  // click in a page counts), closes it, as the menu does.
  useEffect(() => {
    if (!open || !ownList) {
      return
    }
    const onPointerDown = (event: PointerEvent): void => {
      const target = event.target
      if (
        target instanceof Element &&
        (target.closest(`[${START_BOX_LIST_ATTR}]`) ||
          target.closest('[data-radix-popper-content-wrapper]') ||
          // The command box's chat input draws its @ and / menus on the page body.
          target.closest('[data-focus-behavior="composer-suggestions"]') ||
          useStartBox.getState().anchor?.contains(target))
      ) {
        return
      }
      closeStartBox()
    }
    const onBlur = (): void => {
      // The command box's chat input opens the file picker for Attach: the window loses focus,
      // but the focus stays in the box. A click in a page moves the focus to the page.
      if (
        useCommandBoxComposer.getState().active &&
        document.activeElement?.closest(`[${START_BOX_LIST_ATTR}]`)
      ) {
        return
      }
      closeStartBox()
    }
    window.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('blur', onBlur)
    }
  }, [open, ownList])

  if (!open) {
    return null
  }
  if (ownList) {
    return listSlot
      ? createPortal(
          <AgentSetupInlineContext.Provider value="list">{list}</AgentSetupInlineContext.Provider>,
          listSlot
        )
      : null
  }
  if (!anchor && !at) {
    return null
  }
  // Under a pane's "+": a box over the button, so the menu opens right under it.
  const atRect = at?.getBoundingClientRect()
  return (
    <DropdownMenu
      open
      onOpenChange={(next) => {
        if (!next) {
          closeStartBox()
          setMenuOpen(false)
        }
      }}
      modal={false}
    >
      {atRect
        ? createPortal(
            <DropdownMenuTrigger asChild>
              <span
                aria-hidden
                className="pointer-events-none fixed"
                style={{
                  left: atRect.left,
                  top: atRect.top,
                  width: atRect.width,
                  height: atRect.height
                }}
              />
            </DropdownMenuTrigger>,
            document.body
          )
        : anchor
          ? createPortal(
              <DropdownMenuTrigger asChild>
                {/* A point just right of the box's top: the menu opens beside the sidebar, so
                    the tree and its dashed "lands here" row stay in view. */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute top-0 h-0 w-0"
                  style={{ insetInlineStart: 'calc(100% + 14px)' }}
                />
              </DropdownMenuTrigger>,
              anchor
            )
          : null}
      {/* Agent options open inline here, not as a side menu (fleet/plans/start-box-results.md). */}
      <AgentSetupInlineContext.Provider value="menu">{children}</AgentSetupInlineContext.Provider>
    </DropdownMenu>
  )
}
