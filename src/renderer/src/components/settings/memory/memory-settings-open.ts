import { useAppStore } from '@/store'

/** Settings → Memory, the shared agent memory's page. */
export function openMemorySettings(): void {
  const { openSettingsTarget, openSettingsPage } = useAppStore.getState()
  openSettingsTarget({ pane: 'memory', repoId: null })
  openSettingsPage()
}
