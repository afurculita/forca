import { beforeEach, describe, expect, it } from 'vitest'
import type { AppState } from '@/store/types'
import { planNewBrowserTabProfile } from '@/store/slices/browser/profiles/browser-new-tab-profile'
import type { BrowserSessionProfile } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import {
  LOCAL_EXECUTION_HOST_ID,
  toRuntimeExecutionHostId,
  toSshExecutionHostId
} from '../../../../../shared/execution-host/execution-host'
import { useForcaProfiles } from './profile-store'
import { forcaWorkspaceProfilePick, resolveWorkspacePick } from './workspace-pick'

const profile = (id: string): BrowserSessionProfile => ({
  id,
  scope: id === 'default' ? 'default' : 'isolated',
  partition: `persist:${id}`,
  label: id,
  source: null
})
const listed = [profile('default'), profile('work')]

beforeEach(() => {
  useForcaProfiles.setState({ workspacePicks: {}, deletedPickNotes: {}, looks: {} })
})

describe('resolveWorkspacePick', () => {
  it('follows the project when there is no pick', () => {
    expect(resolveWorkspacePick(undefined, listed)).toBeUndefined()
  })

  it('maps Default to null and keeps a listed profile', () => {
    expect(resolveWorkspacePick('default', listed)).toBeNull()
    expect(resolveWorkspacePick('work', listed)).toBe('work')
  })

  it('falls back when a real listing proves the profile was deleted', () => {
    expect(resolveWorkspacePick('gone', listed)).toBeUndefined()
  })

  it('trusts the pick before the list has loaded', () => {
    expect(resolveWorkspacePick('work', undefined)).toBe('work')
    expect(resolveWorkspacePick('work', [])).toBe('work')
  })
})

describe('forcaWorkspaceProfilePick', () => {
  const state = { browserSessionProfilesByHostId: { [LOCAL_EXECUTION_HOST_ID]: listed } }

  it('applies to local and SSH pages only', () => {
    useForcaProfiles.getState().setWorkspacePick('wt-1', 'work')
    expect(forcaWorkspaceProfilePick(state, 'wt-1', LOCAL_EXECUTION_HOST_ID)).toBe('work')
    expect(forcaWorkspaceProfilePick(state, 'wt-1', toSshExecutionHostId('box'))).toBe('work')
    expect(forcaWorkspaceProfilePick(state, 'wt-1', toRuntimeExecutionHostId('env'))).toBe(
      undefined
    )
    expect(forcaWorkspaceProfilePick(state, 'wt-2', LOCAL_EXECUTION_HOST_ID)).toBeUndefined()
  })

  it('comes first in the new-tab order, before the project pick', () => {
    useForcaProfiles.getState().setWorkspacePick('wt-1', 'work')
    // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the workspace pick returns before any other field is read.
    const appState = state as unknown as AppState
    expect(planNewBrowserTabProfile(appState, 'wt-1', LOCAL_EXECUTION_HOST_ID)).toEqual({
      kind: 'profile',
      profileId: 'work',
      fromRepoPick: true
    })
  })
})

describe('workspace pick store', () => {
  it('drops picks on a deleted profile and leaves a note', () => {
    const store = useForcaProfiles.getState()
    store.setWorkspacePick('wt-1', 'work')
    store.setWorkspacePick('wt-2', 'default')
    store.forgetProfile('work', 'Work')
    expect(useForcaProfiles.getState().workspacePicks).toEqual({ 'wt-2': 'default' })
    expect(useForcaProfiles.getState().deletedPickNotes).toEqual({ 'wt-1': 'Work' })
  })

  it('forgets a removed workspace and clears its note on a new pick', () => {
    const store = useForcaProfiles.getState()
    store.setWorkspacePick('wt-1', 'work')
    store.forgetProfile('work', 'Work')
    store.setWorkspacePick('wt-1', 'default')
    expect(useForcaProfiles.getState().deletedPickNotes).toEqual({})
    store.forgetWorkspace('wt-1')
    expect(useForcaProfiles.getState().workspacePicks).toEqual({})
  })
})
