// Forca fork: a pane's "+" menu, opened from the sidebar Start box and anchored to it. The menu's
// content is the tab bar's own, so every search, agent and kind works as it does from "+".
import React, { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { DropdownMenu, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { closeStartBox, useStartBox } from './start-box-store'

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

  // The menu closes itself after it starts something; the box then closes with it.
  const shownRef = useRef(false)
  useEffect(() => {
    if (!open) {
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
          <span aria-hidden className="pointer-events-none absolute inset-0" />
        </DropdownMenuTrigger>,
        anchor
      )}
      {children}
    </DropdownMenu>
  )
}
