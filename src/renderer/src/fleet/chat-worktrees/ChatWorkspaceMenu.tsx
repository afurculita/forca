// Forca fork: while a chat is empty, the composer footer's folder chip is a menu: work here, or in
// its own worktree (fleet/plans/chat-worktrees.md, phase 2).
import { useState } from 'react'
import { Check, ChevronDown, Copy, Folder, GitBranchPlus, GitMerge, Undo2 } from 'lucide-react'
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
import { BRANCH_SOURCE_KEYS, canBranchChatWorktree } from './chat-worktree-launch'
import { useChatCanContinueElsewhere, useChatIsEmpty } from './chat-empty-registry'
import {
  continueChatInParent,
  moveChatBackToParent,
  moveChatToOwnWorktree
} from './move-chat-to-worktree'
import { MERGE_PARENT_KEYS, mergeIntoParent, mergeParentName } from './merge-into-parent-action'

/** True when an empty chat here can move into its own worktree. */
function useCanMove(terminalTabId: string, worktreeId: string | undefined, isWorking: boolean) {
  const empty = useChatIsEmpty(terminalTabId)
  const canBranch = useAppStoreFields(BRANCH_SOURCE_KEYS, (state) =>
    worktreeId ? canBranchChatWorktree(state, worktreeId) : false
  )
  return empty && !isWorking && canBranch
}

/** True while the footer should show the menu instead of the plain copy chip: the chat can move,
 *  or it works in a worktree that can merge into the one it came from. */
export function useChatWorkspaceMenuShown(
  terminalTabId: string,
  worktreeId: string | undefined,
  isWorking: boolean
): boolean {
  const canMove = useCanMove(terminalTabId, worktreeId, isWorking)
  const parentName = useAppStoreFields(MERGE_PARENT_KEYS, (state) =>
    mergeParentName(state, worktreeId)
  )
  return canMove || parentName !== null
}

export function ChatWorkspaceMenu({
  terminalTabId,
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
  const [moving, setMoving] = useState(false)
  const canMove = useCanMove(terminalTabId, worktreeId, isWorking)
  const parentName = useAppStoreFields(MERGE_PARENT_KEYS, (state) =>
    mergeParentName(state, worktreeId)
  )
  const empty = useChatIsEmpty(terminalTabId)
  // An empty chat in a chat worktree goes back to its parent instead of nesting deeper.
  const canMoveBack = empty && !isWorking && parentName !== null
  const canContinue = useChatCanContinueElsewhere(terminalTabId)
  // A started chat continues in its parent through a fork of its latest reply.
  const canContinueBack = !empty && !isWorking && parentName !== null && canContinue
  const move = (run: (tabId: string) => Promise<boolean>): void => {
    setMoving(true)
    void run(terminalTabId).finally(() => setMoving(false))
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          className={className}
          disabled={moving}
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
        <DropdownMenuItem disabled>
          <Check className="size-3.5" aria-hidden />
          {t('fleet.chatWorktrees.workHere', 'Work here')}
        </DropdownMenuItem>
        {canMoveBack ? (
          <DropdownMenuItem onSelect={() => move(moveChatBackToParent)} data-forca-chat-move-back>
            <Undo2 className="size-3.5" aria-hidden />
            <span className="flex flex-col">
              <span>
                {t('fleet.chatWorktrees.workInParent', 'Work in {{name}}', { name: parentName })}
              </span>
              <span className="text-2xs text-muted-foreground">
                {t(
                  'fleet.chatWorktrees.workInParentHint',
                  'Moves this chat and its draft back. This worktree goes if nothing was done in it.'
                )}
              </span>
            </span>
          </DropdownMenuItem>
        ) : null}
        {canContinueBack ? (
          <DropdownMenuItem
            onSelect={() => move(continueChatInParent)}
            data-forca-chat-continue-back
          >
            <Undo2 className="size-3.5" aria-hidden />
            <span className="flex flex-col">
              <span>
                {t('fleet.chatWorktrees.continueInParent', 'Continue in {{name}}', {
                  name: parentName
                })}
              </span>
              <span className="text-2xs text-muted-foreground">
                {t(
                  'fleet.chatWorktrees.continueInParentHint',
                  'Merges this worktree first, then the chat carries on there. This worktree goes once it is empty.'
                )}
              </span>
            </span>
          </DropdownMenuItem>
        ) : null}
        {canMove && !canMoveBack ? (
          <DropdownMenuItem onSelect={() => move(moveChatToOwnWorktree)}>
            <GitBranchPlus className="size-3.5" aria-hidden />
            <span className="flex flex-col">
              <span>{t('fleet.chatWorktrees.workOwn', 'Work in its own worktree')}</span>
              <span className="text-2xs text-muted-foreground">
                {t(
                  'fleet.chatWorktrees.workOwnHint',
                  'A new branch from this one. Your draft comes along.'
                )}
              </span>
            </span>
          </DropdownMenuItem>
        ) : null}
        {parentName && worktreeId ? (
          <DropdownMenuItem
            disabled={isWorking}
            onSelect={() => void mergeIntoParent(worktreeId)}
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
