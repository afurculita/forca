import { afterEach, describe, expect, it } from 'vitest'
import { usePaneTabKinds } from '@/fleet/pane-tab-kinds/pane-tab-kinds'
import type { TabGroup } from '../../../../../../shared/workspace-layout/tab-groups/tab-types'
import type { TerminalTab } from '../../../../../../shared/workspace-layout/terminal-tab-types'
import type { AppState } from '../../../types'
import { buildMainFirstTerminalTabCreateCommand } from './terminal-tab-draft'

const WT = 'wt-1'

function group(id: string): TabGroup {
  return { id, worktreeId: WT, activeTabId: null, tabOrder: [] }
}

function splitState(activeGroupId: string): AppState {
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the command builder reads only these three records.
  return {
    groupsByWorktree: { [WT]: [group('chats'), group('other')] },
    activeGroupIdByWorktree: { [WT]: activeGroupId },
    unifiedTabsByWorktree: { [WT]: [] }
  } as unknown as AppState
}

// oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the builder reads only the id and optional launch fields.
const draft = { tab: { id: 'new-terminal' } as TerminalTab, initialLeafId: 'leaf-1' }

afterEach(() => {
  usePaneTabKinds.getState().setAllowed('chats', null)
})

describe('main-first terminal create and pane limits', () => {
  it('sends a new terminal away from a chats-only pane that has focus', () => {
    usePaneTabKinds.getState().setAllowed('chats', ['chat'])
    const command = buildMainFirstTerminalTabCreateCommand(
      splitState('chats'),
      WT,
      undefined,
      draft,
      {}
    )
    expect(command.groupId).toBe('other')
  })

  it('sends a new terminal away from a chats-only pane it was asked to open in', () => {
    usePaneTabKinds.getState().setAllowed('chats', ['chat'])
    const command = buildMainFirstTerminalTabCreateCommand(
      splitState('other'),
      WT,
      'chats',
      draft,
      {}
    )
    expect(command.groupId).toBe('other')
  })

  it('keeps the requested pane when it has no limit', () => {
    const command = buildMainFirstTerminalTabCreateCommand(
      splitState('other'),
      WT,
      'chats',
      draft,
      {}
    )
    expect(command.groupId).toBe('chats')
  })
})
