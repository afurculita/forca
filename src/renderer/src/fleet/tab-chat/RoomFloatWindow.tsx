import { useMemo } from 'react'
import { Maximize2, Minus, Sparkles } from 'lucide-react'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { tabGroupBodyAnchorName } from '@/components/tab-group/retained-pane/tab-group-body-anchor'
import type { ChatRoomView } from '../chat-rooms/chat-room-model'
import { ROOM_FOCUS_RING } from '../chat-rooms/ChatRoomHeaderControls'
import { tabChatTabIn, unfoldRoomChat } from './tab-chat-actions'
import {
  DockButton,
  HUD_FLOAT_SIZE,
  HeaderButton,
  ModeSwitch,
  useFrameDrag,
  useFrameStyle
} from './tab-chat-frame'
import { chromeWorkspaceFor, useBrowserChromeInset } from './browser-chrome-inset'
import { TabChatQuickBody } from './TabChatQuickBody'
import { useTabChat } from './tab-chat-store'
import { tabTitle } from './tab-context-read'

/**
 * A room's chat folded into a window over the room's tabs (fleet/plans/tab-chat.md, step 3). The
 * room's chat pane is out of the layout, so this window's body carries that pane's CSS anchor:
 * the real chat view draws inside it, untouched. Quick shows quick answers about the tab instead
 * (the anchor shrinks to nothing, so the chat draws nowhere); the pill keeps the chat out of sight.
 * In a page room (`rootPane`) it floats over the parent on the left, and stays floating: the left
 * is the parent's, so there is no "put the chat back" (rooms-simplify.md step 6b).
 */
export function RoomFloatWindow({
  view,
  rootPane
}: {
  view: ChatRoomView
  rootPane: string | null
}): React.JSX.Element {
  const t = useTranslate()
  const over = rootPane ?? view.right
  const pane = useMemo(
    () => ({ worktreeId: view.worktreeId, groupId: over }),
    [view.worktreeId, over]
  )
  const collapsed = useTabChat((s) => s.collapsed[view.worktreeId] === true)
  const mode = useTabChat((s) => s.mode[view.worktreeId] ?? 'agent')
  const chatTitle = useAppStoreFields(['unifiedTabsByWorktree'], (state) => {
    const tab = (state.unifiedTabsByWorktree[view.worktreeId] ?? []).find(
      (candidate) => candidate.id === view.chatTabId
    )
    return tab ? tabTitle(tab) : ''
  })
  const tab = useAppStoreFields(['groupsByWorktree', 'unifiedTabsByWorktree'], (state) =>
    tabChatTabIn(state, pane)
  )
  const agent = mode === 'agent' && !collapsed
  const docked = useTabChat((s) => s.layout === 'sheet')
  const sheetTop = useBrowserChromeInset(chromeWorkspaceFor(tab), over, docked && !collapsed)
  const { style, offset, layout } = useFrameStyle(
    view.worktreeId,
    over,
    collapsed ? {} : HUD_FLOAT_SIZE,
    collapsed,
    sheetTop
  )
  const startDrag = useFrameDrag(view.worktreeId, offset)
  const setCollapsed = useTabChat((s) => s.setCollapsed)
  const setMode = useTabChat((s) => s.setMode)
  const anchor = (
    <div
      aria-hidden
      data-tab-chat-room-anchor={agent ? 'open' : 'hidden'}
      className={agent ? 'pointer-events-none min-h-0 flex-1' : 'size-0 flex-none'}
      style={{ anchorName: tabGroupBodyAnchorName(view.left) }}
    />
  )

  if (collapsed) {
    return (
      <div style={style} data-tab-chat-room-window="collapsed">
        {anchor}
        <button
          type="button"
          data-tab-chat-room-pill=""
          onClick={() => setCollapsed(view.worktreeId, false)}
          className={cn(
            'flex max-w-[260px] items-center gap-1.5 rounded-full border border-border bg-popover px-3 py-1.5 text-xs text-popover-foreground shadow-lg hover:bg-accent',
            ROOM_FOCUS_RING
          )}
        >
          <Sparkles aria-hidden className="size-3.5 text-primary" />
          <span className="truncate">{chatTitle || t('fleet.tabChat.agent', 'Agent')}</span>
        </button>
      </div>
    )
  }

  return (
    <div
      data-tab-chat-room-window={mode}
      data-hud=""
      data-hud-layout={layout}
      data-hud-agent={agent ? '' : undefined}
      role="dialog"
      aria-label={chatTitle}
      style={style}
    >
      <div data-hud-part="header" onPointerDown={layout === 'float' ? startDrag : undefined}>
        <span data-hud-part="title">{chatTitle}</span>
        <ModeSwitch
          mode={mode}
          quickLabel={t('fleet.tabChat.quick', 'Quick')}
          agentLabel={t('fleet.tabChat.agent', 'Agent')}
          onQuick={() => setMode(view.worktreeId, 'quick')}
          onAgent={() => setMode(view.worktreeId, 'agent')}
        />
        {rootPane ? null : (
          <HeaderButton
            data="unfold"
            label={t('fleet.tabChat.unfold', 'Put the chat back on the left')}
            onClick={() => unfoldRoomChat(view)}
          >
            <Maximize2 aria-hidden className="size-3.5" />
          </HeaderButton>
        )}
        <DockButton
          layout={layout}
          floatLabel={t('fleet.tabChat.float', 'Float over the tab')}
          sheetLabel={t('fleet.tabChat.dock', 'Dock to the side')}
        />
        <HeaderButton
          data="collapse"
          label={t('fleet.tabChat.collapse', 'Shrink (⌥Space)')}
          onClick={() => setCollapsed(view.worktreeId, true)}
        >
          <Minus aria-hidden className="size-3.5" />
        </HeaderButton>
      </div>
      {anchor}
      {agent ? null : tab ? (
        <TabChatQuickBody tab={tab} />
      ) : (
        <p className="px-3.5 py-3 text-xs text-muted-foreground">
          {t('fleet.tabChat.noTab', 'Nothing to ask about in this tab.')}
        </p>
      )}
    </div>
  )
}
