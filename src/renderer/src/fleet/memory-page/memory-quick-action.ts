// Forca fork: "Open Project Memory" in the command palette: the Memory page, on the project in use.
import { Brain } from 'lucide-react'
import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store/index'
import type { CmdJQuickAction } from '@/components/cmd-j/quick-actions'
import { openMemoryPage } from './memory-page-open'

export const OPEN_PROJECT_MEMORY_ACTION_ID = 'open-project-memory'

export function getMemoryQuickAction(): CmdJQuickAction {
  return {
    id: OPEN_PROJECT_MEMORY_ACTION_ID,
    kind: 'action',
    title: translate('fleet.memoryPage.paletteTitle', 'Open Project Memory'),
    description: translate(
      'fleet.memoryPage.paletteDescription',
      'See and change what agents remember about this project, and the knowledge base.'
    ),
    icon: Brain,
    verbKeywords: [
      translate('fleet.memoryPage.paletteVerbMemory', 'memory'),
      translate('fleet.memoryPage.paletteVerbProject', 'project memory'),
      translate('fleet.memoryPage.paletteVerbKnowledge', 'knowledge base')
    ],
    isAvailable: (ctx) =>
      useAppStore.getState().settings?.experimentalSharedMemory !== true
        ? { available: false, reason: 'no-active-workspace' }
        : ctx.activeWorktreeId
          ? { available: true }
          : { available: false, reason: 'no-active-workspace' },
    run: async (ctx) => {
      openMemoryPage({ workspaceId: ctx.activeWorktreeId })
      return { status: 'ok' }
    }
  }
}
