import { useMemo } from 'react'
import { useShallow } from '@/store/shallow'
import type { BrowserWorkspace } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import type { TabGroup } from '../../../../../shared/workspace-layout/tab-groups/tab-types'
import type { TerminalTab } from '../../../../../shared/workspace-layout/terminal-tab-types'
import { useAppStore } from '../../../store/index'
import {
  createTabGroupItemSelectors,
  useTabGroupItemProjections
} from './useTabGroupItemProjections'
import { useTabGroupTabCloseCommands } from './useTabGroupTabCloseCommands'
import { useTabGroupCloseScopeCommands } from './useTabGroupCloseScopeCommands'
import { useTabGroupActivationCommands } from './useTabGroupActivationCommands'
import { useTabGroupCreationCommands } from './useTabGroupCreationCommands'
import { appStoreActions } from '@/store/actions'
import { useChatRoomStripFiles, useChatRoomStripTabs } from '@/fleet/chat-rooms/use-chat-room-view'

const EMPTY_GROUPS: readonly TabGroup[] = []
const EMPTY_BROWSER_TABS: readonly BrowserWorkspace[] = []
const EMPTY_TERMINAL_TABS: readonly TerminalTab[] = []

export function useTabGroupWorkspaceModel({
  groupId,
  worktreeId
}: {
  groupId: string
  worktreeId: string
}) {
  const {
    selectGroupTabs,
    selectEditorItems,
    selectExpandedPaneByTabId,
    selectTerminalLayoutsByTabId
  } = useMemo(() => createTabGroupItemSelectors(worktreeId, groupId), [worktreeId, groupId])
  // Forca fork: a chat room's right strip shows only the room's own tabs.
  const worktreeState = useChatRoomStripTabs(
    worktreeId,
    groupId,
    useAppStore(
      useShallow((state) => ({
        // Why: reuse stable EMPTY_* fallbacks; fresh `?? []` arrays break Zustand v5 snapshot identity and cause an infinite render loop.
        groups: state.groupsByWorktree[worktreeId] ?? EMPTY_GROUPS,
        groupTabs: selectGroupTabs(state),
        terminalTabs: state.tabsByWorktree[worktreeId] ?? EMPTY_TERMINAL_TABS,
        browserTabs: state.browserTabsByWorktree[worktreeId] ?? EMPTY_BROWSER_TABS,
        expandedPaneByTabId: selectExpandedPaneByTabId(state),
        terminalLayoutsByTabId: selectTerminalLayoutsByTabId(state),
        generatedTabTitlesEnabled: state.settings?.tabAutoGenerateTitle === true,
        mobileEmulatorEnabled: state.settings?.mobileEmulatorEnabled !== false
      }))
    )
  )
  // Forca fork: files too, as their own selector skips the room filter above.
  const editorItems = useChatRoomStripFiles(useAppStore(selectEditorItems), worktreeState.groupTabs)

  const focusGroup = appStoreActions.focusGroup
  const makePreviewFilePermanent = appStoreActions.makePreviewFilePermanent
  const pinFile = appStoreActions.pinFile
  const setTabCustomTitle = appStoreActions.setTabCustomTitle
  const setTabColor = appStoreActions.setTabColor

  const {
    group,
    groupTabs,
    activeTab,
    terminalTabs,
    browserItems,
    agentSessionItems,
    tabBarOrder
  } = useTabGroupItemProjections({ groupId, worktreeId, worktreeState })

  const { closeItem, closeMany } = useTabGroupTabCloseCommands({ worktreeId })

  const { closeGroup, closeAllEditorTabsInGroup, closeOthers, closeToRight, closeToLeft } =
    useTabGroupCloseScopeCommands({
      groupId,
      worktreeId,
      closeItem,
      closeMany
    })

  const {
    activateTerminal,
    toggleTerminalPaneExpand,
    activateEditor,
    activateBrowser,
    activateAgentSession
  } = useTabGroupActivationCommands({ groupId, worktreeId, groupTabs, worktreeState })

  const creationCommands = useTabGroupCreationCommands({ groupId, worktreeId, worktreeState })

  return {
    group,
    activeTab,
    browserItems,
    editorItems,
    agentSessionItems,
    terminalTabs,
    tabBarOrder,
    groupTabs,
    expandedPaneByTabId: worktreeState.expandedPaneByTabId,
    commands: {
      focusGroup: () => {
        focusGroup(worktreeId, groupId)
      },
      activateAgentSession,
      activateBrowser,
      activateEditor,
      activateTerminal,
      closeAllEditorTabsInGroup,
      closeGroup,
      closeItem,
      closeOthers,
      closeToRight,
      closeToLeft,
      ...creationCommands,
      makePreviewFilePermanent,
      pinFile,
      setTabColor,
      setTabCustomTitle,
      toggleTerminalPaneExpand
    }
  }
}
