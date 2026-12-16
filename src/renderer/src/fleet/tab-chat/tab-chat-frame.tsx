// Forca fork: the pieces both floating windows share: placement over a pane, drag, header buttons.
import { useCallback, useMemo } from 'react'
import { FileText, GitCompare, Globe, SquareTerminal } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { tabGroupBodyAnchorName } from '@/components/tab-group/retained-pane/tab-group-body-anchor'
import type { TabChatKind } from '../../../../shared/fleet/tab-chat/tab-chat-prompt'
import { ROOM_FOCUS_RING } from '../chat-rooms/ChatRoomHeaderControls'
import {
  DEFAULT_TAB_CHAT_OFFSET,
  useTabChat,
  type TabChatMode,
  type TabChatOffset
} from './tab-chat-store'

export const KIND_ICON: Record<TabChatKind, typeof Globe> = {
  page: Globe,
  terminal: SquareTerminal,
  file: FileText,
  diff: GitCompare
}

const EDGE = 8

/** Placement over a pane's body by its CSS anchor, from its bottom-right corner. */
export function useFrameStyle(
  worktreeId: string,
  groupId: string,
  size: { width?: string; height?: string } = {}
): { style: React.CSSProperties; offset: TabChatOffset } {
  const offset = useTabChat((s) => s.offsets[worktreeId] ?? DEFAULT_TAB_CHAT_OFFSET)
  const anchor = tabGroupBodyAnchorName(groupId)
  const style = useMemo<React.CSSProperties>(
    () => ({
      position: 'absolute',
      positionAnchor: anchor,
      right: `calc(anchor(${anchor} right) + ${offset.right}px)`,
      bottom: `calc(anchor(${anchor} bottom) + ${offset.bottom}px)`,
      maxHeight: `calc(anchor-size(${anchor} height) - ${2 * EDGE}px)`,
      maxWidth: `calc(anchor-size(${anchor} width) - ${2 * EDGE}px)`,
      ...(size.width ? { width: size.width } : {}),
      ...(size.height ? { height: size.height.replaceAll('ANCHOR', anchor) } : {}),
      zIndex: 40
    }),
    [anchor, offset.right, offset.bottom, size.width, size.height]
  )
  return { style, offset }
}

/** Drag by the header: moves the window's distance from the pane's bottom-right corner. */
export function useFrameDrag(
  worktreeId: string,
  offset: TabChatOffset
): (event: React.PointerEvent<HTMLElement>) => void {
  return useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (event.button !== 0) {
        return
      }
      const header = event.currentTarget
      const box = header.parentElement?.getBoundingClientRect()
      const start = { x: event.clientX, y: event.clientY, ...offset }
      header.setPointerCapture(event.pointerId)
      const move = (next: PointerEvent): void => {
        const right = start.right - (next.clientX - start.x)
        const bottom = start.bottom - (next.clientY - start.y)
        // Keep the window on screen: its left and top edges stop at the app window's edges.
        const maxRight = box ? start.right + box.left - EDGE : right
        const maxBottom = box ? start.bottom + box.top - EDGE : bottom
        useTabChat.getState().setOffset(worktreeId, {
          right: Math.round(Math.min(Math.max(EDGE, right), maxRight)),
          bottom: Math.round(Math.min(Math.max(EDGE, bottom), maxBottom))
        })
      }
      const end = (): void => {
        header.removeEventListener('pointermove', move)
        header.removeEventListener('pointerup', end)
        header.removeEventListener('pointercancel', end)
      }
      header.addEventListener('pointermove', move)
      header.addEventListener('pointerup', end)
      header.addEventListener('pointercancel', end)
    },
    [worktreeId, offset]
  )
}

export function HeaderButton({
  label,
  data,
  onClick,
  children
}: {
  label: string
  data: string
  onClick: () => void
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <button
      type="button"
      {...{ [`data-tab-chat-${data}`]: '' }}
      aria-label={label}
      title={label}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={onClick}
      className={cn(
        'rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground',
        ROOM_FOCUS_RING
      )}
    >
      {children}
    </button>
  )
}

/** Quick | Agent. Without `onAgent` it shows only the Quick label. */
export function ModeSwitch({
  mode,
  quickLabel,
  agentLabel,
  onQuick,
  onAgent
}: {
  mode: TabChatMode
  quickLabel: string
  agentLabel: string
  onQuick: () => void
  onAgent?: () => void
}): React.JSX.Element {
  if (!onAgent) {
    return (
      <span className="rounded-full bg-accent px-2 py-px text-[11px] text-muted-foreground">
        {quickLabel}
      </span>
    )
  }
  const item = (on: boolean, label: string, value: TabChatMode, act: () => void) => (
    <button
      type="button"
      data-tab-chat-mode={value}
      aria-pressed={on}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={act}
      className={cn(
        'rounded-full px-2 py-px text-[11px]',
        on
          ? 'bg-background text-foreground shadow-sm'
          : 'text-muted-foreground hover:text-foreground',
        ROOM_FOCUS_RING
      )}
    >
      {label}
    </button>
  )
  return (
    <div className="flex rounded-full bg-accent p-0.5">
      {item(mode === 'quick', quickLabel, 'quick', onQuick)}
      {item(mode === 'agent', agentLabel, 'agent', onAgent)}
    </div>
  )
}
