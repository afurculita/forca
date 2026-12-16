// Forca fork: the pieces both floating windows share: placement over a pane, drag, header buttons.
import './tab-chat-hud.css'
import { useCallback, useMemo } from 'react'
import {
  FileText,
  GitCompare,
  Globe,
  PanelRight,
  PictureInPicture2,
  Sparkles,
  SquareTerminal
} from 'lucide-react'
import { tabGroupBodyAnchorName } from '@/components/tab-group/retained-pane/tab-group-body-anchor'
import type { TabChatKind } from '../../../../shared/fleet/tab-chat/tab-chat-prompt'
import {
  DEFAULT_TAB_CHAT_OFFSET,
  useTabChat,
  type TabChatLayout,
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

/** The floating window's size: big enough for the chat page's composer, never taller than the pane. */
export const HUD_FLOAT_SIZE = {
  width: '540px',
  height: 'min(560px, calc(anchor-size(ANCHOR height) - 16px))'
}
const SHEET_WIDTH = 460

/**
 * Placement over a pane's body by its CSS anchor: floating from its bottom-right corner, or as a
 * sheet along its right edge, full height.
 */
export function useFrameStyle(
  worktreeId: string,
  groupId: string,
  size: { width?: string; height?: string } = {},
  floatOnly = false,
  sheetTop = 0
): { style: React.CSSProperties; offset: TabChatOffset; layout: TabChatLayout } {
  const offset = useTabChat((s) => s.offsets[worktreeId] ?? DEFAULT_TAB_CHAT_OFFSET)
  const chosen = useTabChat((s) => s.layout)
  // A shrunk pill never docks: a full-height sheet would block clicks down the pane's edge.
  const layout = floatOnly ? 'float' : chosen
  const anchor = tabGroupBodyAnchorName(groupId)
  const style = useMemo<React.CSSProperties>(() => {
    if (layout === 'sheet') {
      return {
        position: 'absolute',
        positionAnchor: anchor,
        // Below the page's address bar when there is one, else at the top of the tab.
        top: `calc(anchor(${anchor} top) + ${sheetTop}px)`,
        bottom: `anchor(${anchor} bottom)`,
        right: `anchor(${anchor} right)`,
        width: `min(${SHEET_WIDTH}px, calc(anchor-size(${anchor} width) - 80px))`,
        zIndex: 40
      }
    }
    return {
      position: 'absolute',
      positionAnchor: anchor,
      right: `calc(anchor(${anchor} right) + ${offset.right}px)`,
      bottom: `calc(anchor(${anchor} bottom) + ${offset.bottom}px)`,
      maxHeight: `calc(anchor-size(${anchor} height) - ${2 * EDGE}px)`,
      maxWidth: `calc(anchor-size(${anchor} width) - ${2 * EDGE}px)`,
      ...(size.width ? { width: size.width } : {}),
      ...(size.height ? { height: size.height.replaceAll('ANCHOR', anchor) } : {}),
      zIndex: 40
    }
  }, [anchor, layout, offset.right, offset.bottom, size.width, size.height, sheetTop])
  return { style, offset, layout }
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
      data-hud-part="button"
      {...{ [`data-tab-chat-${data}`]: '' }}
      aria-label={label}
      title={label}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

/** Float ⇄ sheet: the window floats over the pane, or docks along its right edge. */
export function DockButton({
  layout,
  floatLabel,
  sheetLabel
}: {
  layout: TabChatLayout
  floatLabel: string
  sheetLabel: string
}): React.JSX.Element {
  const toSheet = layout === 'float'
  return (
    <HeaderButton
      data="dock"
      label={toSheet ? sheetLabel : floatLabel}
      onClick={() => useTabChat.getState().setLayout(toSheet ? 'sheet' : 'float')}
    >
      {toSheet ? (
        <PanelRight aria-hidden className="size-3.5" />
      ) : (
        <PictureInPicture2 aria-hidden className="size-3.5" />
      )}
    </HeaderButton>
  )
}

/** The tab kind's icon in a small glass tile at the start of the header. */
export function KindTile({ kind }: { kind: TabChatKind | null }): React.JSX.Element {
  const Icon = kind ? KIND_ICON[kind] : Sparkles
  return (
    <span data-hud-part="kind">
      <Icon aria-hidden className="size-3.5" />
    </span>
  )
}

/** Quick | Agent. Without `onAgent` it shows only Quick, pressed. */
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
  const item = (on: boolean, label: string, value: TabChatMode, act: () => void) => (
    <button
      type="button"
      data-tab-chat-mode={value}
      aria-pressed={on}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={act}
    >
      {label}
    </button>
  )
  return (
    <div data-hud-part="seg">
      {item(mode === 'quick', quickLabel, 'quick', onQuick)}
      {onAgent ? item(mode === 'agent', agentLabel, 'agent', onAgent) : null}
    </div>
  )
}
