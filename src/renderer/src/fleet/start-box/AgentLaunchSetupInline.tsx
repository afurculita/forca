// Forca fork (fleet/plans/start-box-results.md, step 5): the inline form of an agent's options.
// The agent row stays a menu row; its › (or →) opens the options as a panel right under it, in the
// same list. ← or Esc closes the panel and puts focus back where it was.
import React, {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  type ReactElement,
  type ReactNode
} from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import * as DropdownMenuPrimitive from 'radix-ui/dropdown-menu'
import * as Slot from 'radix-ui/slot'
import { Button } from '@/components/ui/button'
import { menuSubTriggerVariants, useMenuDensity } from '@/components/ui/menu-item'
import { keepItemFromStealingFocus } from '@/components/ui/menu-item-focus-guard'
import { submenuArrowLeftOwnedByTarget } from '@/components/agent/agent-launch-submenu-keys'
import { cn } from '@/lib/class-names'
import { AGENT_SETUP_INLINE_ATTR, useAgentSetupInline } from './agent-setup-inline'

export type AgentLaunchSetupInlineProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  renderAnchor: (trigger: ReactElement) => ReactElement
  disabled?: boolean
  label: string
  returnFocus?: () => void
  /** Upstream's side panel opens on hover; the inline panel ignores it. */
  onHoverIntent?: () => void
  children: (focusPanel: boolean) => ReactNode
}

export function AgentLaunchSetupInline({
  open,
  onOpenChange,
  renderAnchor,
  disabled,
  label,
  returnFocus,
  children
}: AgentLaunchSetupInlineProps): React.JSX.Element {
  const density = useMenuDensity(undefined)
  // In the sidebar list there is no menu around the row, so it cannot be a menu item.
  const inMenu = useAgentSetupInline() !== 'list'
  const item = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const panelId = useId()

  const giveFocusBack = (): void => {
    if (returnFocus) {
      returnFocus()
    } else {
      item.current?.focus({ preventScroll: true })
    }
  }
  const focusPanelSearch = (): void => {
    panel.current
      ?.querySelector<HTMLInputElement>('[cmdk-input]:not(:disabled)')
      ?.focus({ preventScroll: true })
  }
  const openPanel = (): void => {
    if (open) {
      focusPanelSearch()
      return
    }
    onOpenChange(true)
  }
  const close = (): void => {
    onOpenChange(false)
    giveFocusBack()
  }

  // A close the caller drives (another row opened, a launch) unmounts a focused panel; keep focus.
  const wasOpen = useRef(open)
  useLayoutEffect(() => {
    const closed = wasOpen.current && !open
    wasOpen.current = open
    const active = document.activeElement
    if (closed && (!active || active === document.body)) {
      giveFocusBack()
    }
  })

  // The menu scrolls; bring the whole panel, Launch buttons included, into view when it opens.
  // Focus goes into the panel, so Esc and ← close it rather than the whole menu: the model search
  // when it is ready, else the panel itself (the search stays disabled while models load).
  useLayoutEffect(() => {
    const box = panel.current
    if (!open || !box) {
      return
    }
    box.scrollIntoView({ block: 'nearest' })
    const frame = window.requestAnimationFrame(() => {
      if (box.contains(document.activeElement)) {
        return
      }
      const search = box.querySelector<HTMLInputElement>('[cmdk-input]:not(:disabled)')
      ;(search ?? box).focus({ preventScroll: true })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [open])

  // Esc inside the panel closes only the panel. The menu's own Esc listener runs on the document in
  // the capture phase and skips an event that is already handled, so mark it handled first.
  useEffect(() => {
    if (!open) {
      return
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      const box = panel.current
      if (event.key !== 'Escape' || !box || !(event.target instanceof Node)) {
        return
      }
      if (!box.contains(event.target)) {
        return
      }
      event.preventDefault()
      // An open list inside the panel (such as a model search) takes the first Esc.
      if (!box.querySelector('[contenteditable][aria-expanded="true"]')) {
        onOpenChange(false)
        giveFocusBack()
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  })

  const trigger = (
    <Button
      variant="menu-segment-flush"
      size="icon"
      className="h-auto min-h-6 self-stretch"
      type="button"
      aria-label={label}
      aria-expanded={open}
      aria-controls={open ? panelId : undefined}
      disabled={disabled}
      onPointerUp={(event) => event.preventDefault()}
      onClick={(event) => {
        // The row launches; only the › opens or closes the options.
        event.stopPropagation()
        event.preventDefault()
        if (open) {
          close()
        } else {
          openPanel()
        }
      }}
    >
      {open ? (
        <ChevronDown className="size-3.5 text-current" />
      ) : (
        <ChevronRight className="size-3.5 text-current" />
      )}
    </Button>
  )

  const rowProps = {
    ref: item,
    'data-slot': 'dropdown-menu-item',
    'data-state': open ? 'open' : 'closed',
    className: menuSubTriggerVariants({ density, variant: 'launch-row', menu: 'dropdown' }),
    onPointerMove: keepItemFromStealingFocus(undefined),
    onPointerLeave: keepItemFromStealingFocus(undefined),
    onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>): void => {
      if (disabled || event.target !== event.currentTarget) {
        return
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        openPanel()
      } else if (event.key === 'ArrowLeft' && open) {
        event.preventDefault()
        close()
      }
    }
  }

  return (
    <>
      {inMenu ? (
        <DropdownMenuPrimitive.Item
          asChild
          disabled={disabled}
          onSelect={(event) => event.preventDefault()}
          {...rowProps}
        >
          {renderAnchor(trigger)}
        </DropdownMenuPrimitive.Item>
      ) : (
        <Slot.Root data-disabled={disabled ? '' : undefined} {...rowProps}>
          {renderAnchor(trigger)}
        </Slot.Root>
      )}
      {open ? (
        <div
          ref={panel}
          id={panelId}
          role="group"
          aria-label={label}
          tabIndex={-1}
          {...{ [AGENT_SETUP_INLINE_ATTR]: '' }}
          className={cn(
            'mx-1 mt-0.5 mb-1 flex outline-none max-h-[min(24rem,60vh)] shrink-0 flex-col overflow-hidden rounded-lg border border-black/10 bg-black/[0.02] dark:border-white/10 dark:bg-white/[0.03]'
          )}
          onKeyDown={(event) => {
            // The menu and the search form around this list must not take the panel's keys.
            event.stopPropagation()
            const target = event.target
            if (
              event.key === 'ArrowLeft' &&
              !event.nativeEvent.isComposing &&
              !event.altKey &&
              !event.ctrlKey &&
              !event.metaKey &&
              !event.shiftKey &&
              !submenuArrowLeftOwnedByTarget(target)
            ) {
              event.preventDefault()
              close()
            } else if (event.key === 'Enter' && target instanceof HTMLInputElement) {
              // A text field here sits inside the search form; Enter must not submit that form.
              event.preventDefault()
            }
          }}
          onClick={(event) => event.stopPropagation()}
          onPointerDown={(event) => event.stopPropagation()}
        >
          {children(true)}
        </div>
      ) : null}
    </>
  )
}
