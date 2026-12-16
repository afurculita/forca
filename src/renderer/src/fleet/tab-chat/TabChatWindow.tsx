import { RotateCcw, X } from 'lucide-react'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { useChatRoomView } from '../chat-rooms/use-chat-room-view'
import { useChatTabOwner } from '../chat-rooms/tab-owner-store'
import { foldRoomChat, letItAct, tabChatTabIn } from './tab-chat-actions'
import {
  DockButton,
  HUD_FLOAT_SIZE,
  HeaderButton,
  KindTile,
  ModeSwitch,
  useFrameDrag,
  useFrameStyle
} from './tab-chat-frame'
import { chromeWorkspaceFor, useBrowserChromeInset } from './browser-chrome-inset'
import { TabChatQuickBody } from './TabChatQuickBody'
import { useTabChat, useTabChatThread, type TabChatOpen } from './tab-chat-store'
import { tabChatKind } from './tab-context-read'

/**
 * The floating tab chat (fleet/plans/tab-chat.md, step 2): quick answers about the tab active in
 * a pane. In a room's tab pane, Agent folds the room's chat in here (step 3). On a tab no chat
 * owns, "Let it act" starts one.
 */
export function TabChatWindow({ pane }: { pane: TabChatOpen }): React.JSX.Element | null {
  const t = useTranslate()
  const tab = useAppStoreFields(['groupsByWorktree', 'unifiedTabsByWorktree'], (state) =>
    tabChatTabIn(state, pane)
  )
  const kind = tabChatKind(tab)
  const thread = useTabChatThread(tab?.id ?? null)
  const room = useChatRoomView(pane.worktreeId)
  const owner = useChatTabOwner(pane.worktreeId, tab?.id ?? '')
  const docked = useTabChat((s) => s.layout === 'sheet')
  const sheetTop = useBrowserChromeInset(chromeWorkspaceFor(tab), pane.groupId, docked)
  const { style, offset, layout } = useFrameStyle(
    pane.worktreeId,
    pane.groupId,
    HUD_FLOAT_SIZE,
    false,
    sheetTop
  )
  const startDrag = useFrameDrag(pane.worktreeId, offset)
  // The chat belongs to the tab it was opened on: another tab in this pane hides it.
  if (!tab || !kind || tab.id !== pane.tabId) {
    return null
  }
  const { clearThread, close } = useTabChat.getState()
  const roomHere = room?.right === pane.groupId ? room : null
  const title = {
    page: t('fleet.tabChat.titlePage', 'Ask this page'),
    terminal: t('fleet.tabChat.titleTerminal', 'Ask this terminal'),
    file: t('fleet.tabChat.titleFile', 'Ask this file'),
    diff: t('fleet.tabChat.titleDiff', 'Ask these changes')
  }[kind]

  return (
    <div
      data-tab-chat-window={kind}
      data-hud=""
      data-hud-layout={layout}
      role="dialog"
      aria-label={title}
      style={style}
      className={layout === 'float' ? 'min-h-[260px] min-w-[320px] resize' : undefined}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          close()
        }
      }}
    >
      <div data-hud-part="header" onPointerDown={layout === 'float' ? startDrag : undefined}>
        <KindTile kind={kind} />
        <span data-hud-part="title">{title}</span>
        <ModeSwitch
          mode="quick"
          quickLabel={t('fleet.tabChat.quick', 'Quick')}
          agentLabel={t('fleet.tabChat.agent', 'Agent')}
          onQuick={() => {}}
          onAgent={roomHere ? () => foldRoomChat(roomHere) : undefined}
        />
        {thread.turns.length > 0 ? (
          <HeaderButton
            data="clear"
            label={t('fleet.tabChat.clear', 'Start over')}
            onClick={() => clearThread(tab.id)}
          >
            <RotateCcw aria-hidden className="size-3.5" />
          </HeaderButton>
        ) : null}
        <DockButton
          layout={layout}
          floatLabel={t('fleet.tabChat.float', 'Float over the tab')}
          sheetLabel={t('fleet.tabChat.dock', 'Dock to the side')}
        />
        <HeaderButton data="close" label={t('fleet.tabChat.close', 'Close (Esc)')} onClick={close}>
          <X aria-hidden className="size-3.5" />
        </HeaderButton>
      </div>
      <TabChatQuickBody
        tab={tab}
        footer={
          !roomHere && !owner ? (
            <div className="shrink-0 px-3.5 pb-1.5">
              <button
                type="button"
                data-tab-chat-let-it-act=""
                title={t(
                  'fleet.tabChat.letItActHint',
                  'Start an agent chat that can click, type and run things here'
                )}
                disabled={thread.busy}
                onClick={() => void letItAct(tab)}
                className="rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
              >
                {t('fleet.tabChat.letItAct', 'Let it act →')}
              </button>
            </div>
          ) : null
        }
      />
    </div>
  )
}
