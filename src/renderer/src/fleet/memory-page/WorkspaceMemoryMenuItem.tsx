// Forca fork: "Project memory" on a workspace's right-click menu: the Memory page, on its project.
import { Brain } from 'lucide-react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { openMemoryPage } from './memory-page-open'

export function WorkspaceMemoryMenuItem({
  worktreeId,
  disabled
}: {
  worktreeId: string
  disabled?: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  const on = useAppStoreKey('settings', (settings) => settings?.experimentalSharedMemory === true)
  if (!on) {
    return null
  }
  return (
    <DropdownMenuItem
      onSelect={() => openMemoryPage({ workspaceId: worktreeId })}
      disabled={disabled}
    >
      <Brain className="size-3.5" />
      {t('fleet.memoryPage.projectMemory', 'Project memory')}
    </DropdownMenuItem>
  )
}
