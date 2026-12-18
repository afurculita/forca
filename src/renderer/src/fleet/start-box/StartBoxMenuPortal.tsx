// Forca fork: a pane's "+" menu, opened from the sidebar Start box and anchored to it. The menu's
// content is the tab bar's own, so every search, agent and kind works as it does from "+".
import React, { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { DropdownMenu, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { closeStartBox, noteStartBoxPick, setStartBoxAlt, useStartBox } from './start-box-store'
import { AgentSetupInlineContext, isInAgentSetupInline } from './agent-setup-inline'

export function StartBoxMenuPortal({
  groupId,
  menuOpen,
  setMenuOpen,
  children
}: {
  groupId: string | undefined
  /** The tab bar's own open state: its menu body mounts only while it is true. */
  menuOpen: boolean
  setMenuOpen: (open: boolean) => void
  children: React.ReactNode
}): React.JSX.Element | null {
  const anchor = useStartBox((state) => state.anchor)
  const open = useStartBox((state) => groupId !== undefined && state.groupId === groupId)

  // The menu closes itself after it starts something; the box then closes with it. When the box
  // closes first (⌘T on the empty box), the tab bar's menu closes too, so it never opens at its "+".
  const shownRef = useRef(false)
  useEffect(() => {
    if (!open) {
      if (shownRef.current && menuOpen) {
        setMenuOpen(false)
      }
      shownRef.current = false
      return
    }
    if (menuOpen) {
      shownRef.current = true
    } else if (shownRef.current) {
      closeStartBox()
    } else {
      setMenuOpen(true)
    }
  }, [open, menuOpen, setMenuOpen])

  // A pick in the menu (Enter or a click) notes where its new tab lands; ⌥ makes it a new room.
  // Capture runs before the menu's own handlers start the tab.
  useEffect(() => {
    if (!open) {
      return
    }
    const inMenu = (target: EventTarget | null): boolean =>
      target instanceof Element && target.closest('[role="menu"]') !== null
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Alt') {
        setStartBoxAlt(true)
      } else if (
        event.key === 'Enter' &&
        inMenu(event.target) &&
        // An agent's inline options launch on their own; the search form must not submit.
        !isInAgentSetupInline(event.target)
      ) {
        const newRoom = event.altKey || event.metaKey
        noteStartBoxPick(newRoom)
        // ⌥Enter and ⌘Enter start the top result in a new room. The search field's form does not
        // submit by itself with a modifier held, so submit it here.
        const field = event.target
        if (newRoom && field instanceof HTMLInputElement && field.form) {
          event.preventDefault()
          event.stopPropagation()
          field.form.requestSubmit()
        }
      }
    }
    const onKeyUp = (event: KeyboardEvent): void => {
      if (event.key === 'Alt') {
        setStartBoxAlt(false)
      }
    }
    const onClick = (event: MouseEvent): void => {
      if (inMenu(event.target)) {
        noteStartBoxPick(event.altKey)
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('keyup', onKeyUp, true)
    window.addEventListener('click', onClick, true)
    return () => {
      window.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('keyup', onKeyUp, true)
      window.removeEventListener('click', onClick, true)
    }
  }, [open])

  if (!open || !anchor) {
    return null
  }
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
      {createPortal(
        <DropdownMenuTrigger asChild>
          {/* A point just right of the box's top: the menu opens beside the sidebar, so the
              tree and its dashed "lands here" row stay in view. */}
          <span
            aria-hidden
            className="pointer-events-none absolute top-0 h-0 w-0"
            style={{ insetInlineStart: 'calc(100% + 14px)' }}
          />
        </DropdownMenuTrigger>,
        anchor
      )}
      {/* Agent options open inline here, not as a side menu (fleet/plans/start-box-results.md). */}
      <AgentSetupInlineContext.Provider value>{children}</AgentSetupInlineContext.Provider>
    </DropdownMenu>
  )
}
