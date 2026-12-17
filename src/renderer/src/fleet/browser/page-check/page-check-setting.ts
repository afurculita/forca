import { create } from 'zustand'
import { createSharedLocalJson } from '../../shared-local-json/shared-local-json'

// Forca fork (LOCAL-268): whether Forca reloads and checks a workspace's local page after an
// agent's turn that changed files. Off until the person turns it on from the dev badge's menu.

type Saved = { enabled: boolean }

function parse(raw: unknown): Saved {
  return {
    enabled: typeof raw === 'object' && raw !== null && 'enabled' in raw && raw.enabled === true
  }
}

const shared = createSharedLocalJson({
  key: 'forca.page-check.v1',
  parse,
  split: (path) => path.length === 0
})

export const usePageCheckSetting = create<Saved & { setEnabled: (on: boolean) => void }>((set) => ({
  ...shared.load(),
  setEnabled: (enabled) => {
    set({ enabled })
    shared.save()
  }
}))

shared.connect(
  () => ({ enabled: usePageCheckSetting.getState().enabled }),
  (value) => usePageCheckSetting.setState(value)
)

export function pageCheckEnabled(): boolean {
  return usePageCheckSetting.getState().enabled
}
