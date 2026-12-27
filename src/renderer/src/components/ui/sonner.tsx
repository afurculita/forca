import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon
} from 'lucide-react'
import { useEffect, useRef, type SyntheticEvent } from 'react'
import { Toaster as Sonner, type ToasterProps } from 'sonner'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { MODAL_OVERLAY_CHILD_SELECTOR } from '@/lib/overlay-interaction/body-overlay-attributes'
import { keepPaneFocusPressProps } from '@/lib/overlay-interaction/focus-keeping-press'
import {
  NOTIFICATION_CARD_STACK_BOTTOM,
  NOTIFICATION_CARD_STACK_HEIGHT_VAR
} from '@/lib/notifications/notification-card-stack-height'
import { useNotificationCardLayoutVarReader } from '@/lib/notifications/notification-card-layout-vars'
import { useToasterModalLayer } from './toaster-modal-layer'
import { useLeftPaneNotificationArea } from '@/lib/notifications/left-pane-notification-area'
import { trackSidebarLiveWidth } from '@/components/sidebar/chrome/sidebar-live-width'
import { useTranslate } from '@/i18n/use-translate'
import { useToastClearAll } from '@/fleet/toasts/use-toast-clear-all'

// Why: a short outcome reads best with its action beside it; the toaster's default wraps actions below.
export const INLINE_ACTION_CLASS_NAMES = {
  content: '!basis-0',
  actionButton: '!m-0 !self-center'
}

// Why: a two-way choice ends at the right edge on every row it wraps to, the way the Windows terminal
// weight notice keeps Okay at the end; ml-0 drops the icon indent main.css gives the first button.
export const TRAILING_ACTIONS_CLASS_NAMES = {
  toast: '!justify-end',
  cancelButton: '!ml-0'
}

// Why: scope to real modals; Radix menus/selects also set body pointer-events:none.
function isModalOverlayOpen(element: Element): boolean {
  return element.ownerDocument.body.querySelector(MODAL_OVERLAY_CHILD_SELECTOR) !== null
}

function blockModalToastInteraction(event: SyntheticEvent): void {
  const target = event.target
  if (
    target instanceof Element &&
    target.closest('[data-sonner-toast]') !== null &&
    target.closest('[data-close-button]') === null &&
    isModalOverlayOpen(target)
  ) {
    event.preventDefault()
    event.stopPropagation()
  }
}

const TOASTER_BOTTOM = `calc(${NOTIFICATION_CARD_STACK_BOTTOM} + env(safe-area-inset-bottom, 0px) + var(${NOTIFICATION_CARD_STACK_HEIGHT_VAR}, 0px))`

const TOASTER_STYLE: React.CSSProperties & Record<`--${string}`, string> = {
  '--normal-bg': 'var(--notice-surface)',
  '--normal-text': 'var(--popover-foreground)',
  '--normal-border': 'var(--notice-border)',
  '--border-radius': 'var(--radius)'
}

type ForcaToasterProps = ToasterProps & {
  /** False in windows without the left sidebar; toasts then sit at the bare left edge. */
  followLeftPane?: boolean
}

const Toaster = ({ toastOptions, followLeftPane = true, ...props }: ForcaToasterProps) => {
  const t = useTranslate()
  // Why left: notifications sit over the left sidebar, inset 1rem like the cards, so they never cover the work.
  const area = useLeftPaneNotificationArea(followLeftPane)
  const offset = { bottom: TOASTER_BOTTOM, left: `calc(${area.left} + 1rem)` }
  const style = { ...TOASTER_STYLE, '--width': `calc(${area.width} - 2rem)` }
  const theme = useAppStoreKey('settings', (settings) => settings?.theme) || 'system'
  const wrapperRef = useRef<HTMLDivElement>(null)
  useNotificationCardLayoutVarReader(wrapperRef)
  // Why: the sidebar's live width reaches only tracked elements, so a drag resizes toasts frame by frame.
  useEffect(() => trackSidebarLiveWidth(wrapperRef.current), [])
  const { raised, trackActionOverModal } = useToasterModalLayer(wrapperRef)
  // Forca fork: a Clear all pill under the stack; the stack moves up to make room.
  const clearAll = useToastClearAll(wrapperRef, offset)
  // Lowered behind a modal, toasts keep #32065's close-only gate; raised, their actions run.
  const gateModalToastInteraction = (event: SyntheticEvent): void => {
    if (raised) {
      trackActionOverModal(event)
    } else {
      blockModalToastInteraction(event)
    }
  }

  return (
    <div
      ref={wrapperRef}
      data-toasts-raised={raised ?? undefined}
      onPointerDownCapture={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest('[data-close-button]') &&
          isModalOverlayOpen(event.target)
        ) {
          // Toast interactions must not reach the backdrop or move modal focus.
          event.preventDefault()
          event.stopPropagation()
        } else {
          blockModalToastInteraction(event)
        }
      }}
      onMouseDown={(event) => {
        if (event.target instanceof Element && event.target.closest('[data-close-button]')) {
          keepPaneFocusPressProps.onMouseDown(event)
        }
      }}
      onClickCapture={gateModalToastInteraction}
      onAuxClickCapture={raised ? undefined : blockModalToastInteraction}
      onContextMenuCapture={raised ? undefined : blockModalToastInteraction}
    >
      <Sonner
        theme={theme as ToasterProps['theme']}
        position="bottom-left"
        // Clear the status bar, then any notification cards in this corner, at both breakpoints.
        offset={clearAll.offset}
        mobileOffset={clearAll.offset}
        className="toaster group"
        icons={{
          success: <CircleCheckIcon className="size-4" />,
          info: <InfoIcon className="size-4" />,
          warning: <TriangleAlertIcon className="size-4" />,
          error: <OctagonXIcon className="size-4" />,
          loading: <Loader2Icon className="size-4 animate-spin" />
        }}
        style={style}
        containerAriaLabel={t('auto.components.ui.sonner.notifications', 'Notifications')}
        {...props}
        toastOptions={{
          closeButtonAriaLabel: t('auto.components.ui.sonner.closeToast', 'Close toast'),
          ...toastOptions
        }}
      />
      {clearAll.pill}
    </div>
  )
}

export { Toaster }
