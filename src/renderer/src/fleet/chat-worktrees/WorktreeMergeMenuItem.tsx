// Forca fork: "Merge into <parent>" in a workspace's sidebar menu (fleet/plans/chat-worktrees.md, phase 3).
import { GitMerge } from 'lucide-react'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { MERGE_PARENT_KEYS, mergeIntoParent, mergeParentName } from './merge-into-parent-action'

export function WorktreeMergeMenuItem({
  worktreeId,
  disabled
}: {
  worktreeId: string
  disabled?: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  const parentName = useAppStoreFields(MERGE_PARENT_KEYS, (state) =>
    mergeParentName(state, worktreeId)
  )
  if (!parentName) {
    return null
  }
  return (
    <DropdownMenuItem
      disabled={disabled}
      onSelect={() => void mergeIntoParent(worktreeId)}
      data-forca-merge-into-parent
    >
      <GitMerge className="size-3.5" />
      {t('fleet.chatWorktrees.mergeInto', 'Merge into {{name}}', { name: parentName })}
    </DropdownMenuItem>
  )
}
