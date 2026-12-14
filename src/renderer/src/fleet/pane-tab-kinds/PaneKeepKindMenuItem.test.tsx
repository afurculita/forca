// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from '@/components/ui/context-menu'
import { useAppStore } from '@/store'
import type { Tab, TabGroup } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { PaneKeepKindMenuItem } from './PaneKeepKindMenuItem'

const initialState = useAppStore.getState()

function seedSplitWorktree(): void {
  const tab = { id: 'tab-1', contentType: 'terminal', worktreeId: 'wt-1' } as unknown as Tab
  const groups = [{ id: 'group-1' }, { id: 'group-2' }] as unknown as TabGroup[]
  useAppStore.setState({
    unifiedTabsByWorktree: { 'wt-1': [tab] },
    groupsByWorktree: { 'wt-1': groups }
  })
}

afterEach(() => {
  cleanup()
  useAppStore.setState(initialState, true)
})

describe('PaneKeepKindMenuItem', () => {
  it('opens in a split pane without a render loop', () => {
    seedSplitWorktree()
    render(
      <ContextMenu open>
        <ContextMenuTrigger>Tab</ContextMenuTrigger>
        <ContextMenuContent>
          <PaneKeepKindMenuItem unifiedTabId="tab-1" groupId="group-1" />
        </ContextMenuContent>
      </ContextMenu>
    )
    expect(screen.getByRole('menuitem').textContent).toMatch(/^Keep .+ in this pane$/)
  })
})
