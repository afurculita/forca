// Forca fork: in a child workspace, the composer footer's folder chip is a menu with "Merge into
// <parent>" (fleet/plans/chat-worktrees.md, phase 3). The old move items went in step 6 of
// fleet/plans/child-workspaces.md: Merge and Throw away cover them.
import { ChevronDown, Copy, Folder, GitMerge } from 'lucide-react'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { openMergePreviewOnScreen } from '../spaces/MergePreview'
import { MERGE_PARENT_KEYS, mergeIntoParent, mergeParentName } from './merge-into-parent-action'

/** True while the footer should show the menu instead of the plain copy chip: the chat works in
 *  a child that can merge into the workspace it came from. */
export function useChatWorkspaceMenuShown(
  _terminalTabId: string,
  worktreeId: string | undefined,
  _isWorking: boolean
): boolean {
  return (
    useAppStoreFields(MERGE_PARENT_KEYS, (state) => mergeParentName(state, worktreeId)) !== null
  )
}

export function ChatWorkspaceMenu({
  worktreeId,
  isWorking,
  label,
  className,
  textClassName,
  onCopy
}: {
  terminalTabId: string
  worktreeId: string | undefined
  isWorking: boolean
  /** The folder name the chip shows. */
  label: string
  className: string
  textClassName: string
  onCopy: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const parentName = useAppStoreFields(MERGE_PARENT_KEYS, (state) =>
    mergeParentName(state, worktreeId)
  )
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          className={className}
          data-forca-chat-workspace-menu
          aria-label={t('fleet.chatWorktrees.menuLabel', 'Where this chat works: {{name}}', {
            name: label
          })}
        >
          <Folder className="size-3" aria-hidden />
          <span className={textClassName}>{label}</span>
          <ChevronDown className="size-3 opacity-60" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-64">
        {parentName && worktreeId ? (
          <DropdownMenuItem
            disabled={isWorking}
            onSelect={() => {
              // The preview when a Merge button is on screen, as the child's row and head do.
              if (!openMergePreviewOnScreen(worktreeId)) {
                void mergeIntoParent(worktreeId)
              }
            }}
            data-forca-chat-merge
          >
            <GitMerge className="size-3.5" aria-hidden />
            <span className="flex flex-col">
              <span>
                {t('fleet.chatWorktrees.mergeInto', 'Merge into {{name}}', { name: parentName })}
              </span>
              <span className="text-2xs text-muted-foreground">
                {t(
                  'fleet.chatWorktrees.mergeHint',
                  'Rebase onto it, then move it forward. Stops on conflicts or edits not committed.'
                )}
              </span>
            </span>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onCopy}>
          <Copy className="size-3.5" aria-hidden />
          {t('fleet.chatWorktrees.copyName', 'Copy folder name')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
