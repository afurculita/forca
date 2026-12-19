import { describe, expect, it } from 'vitest'
import { isSettingsShown, settingsTabShown, type SettingsShownState } from './settings-shown'

type Tab = { id: string; url: string }

function state(overrides: {
  activeView?: string
  activeTabType?: string
  activeBrowserTabId?: string | null
  tabs?: Tab[]
}): SettingsShownState {
  return {
    activeView: overrides.activeView ?? 'terminal',
    activeWorktreeId: 'wt',
    activeTabType: overrides.activeTabType ?? 'browser',
    activeBrowserTabId: overrides.activeBrowserTabId ?? 'settings-tab',
    browserTabsByWorktree: {
      wt: overrides.tabs ?? [{ id: 'settings-tab', url: 'forca://settings/terminal' }]
    }
  }
}

describe('isSettingsShown', () => {
  it('sees the Settings tab on screen', () => {
    expect(settingsTabShown(state({}))).toBe(true)
    expect(isSettingsShown(state({}))).toBe(true)
  })

  it('sees the full-window page', () => {
    expect(isSettingsShown(state({ activeView: 'settings', activeTabType: 'terminal' }))).toBe(true)
  })

  it('does not count a Settings tab behind another tab or page', () => {
    expect(isSettingsShown(state({ activeTabType: 'terminal' }))).toBe(false)
    expect(isSettingsShown(state({ activeView: 'tasks' }))).toBe(false)
    expect(
      isSettingsShown(
        state({
          activeBrowserTabId: 'web',
          tabs: [
            { id: 'settings-tab', url: 'forca://settings' },
            { id: 'web', url: 'https://example.com/' }
          ]
        })
      )
    ).toBe(false)
  })
})
