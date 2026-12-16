// Forca fork: while a chat is empty, the composer footer's folder chip is a menu: work here, or in
// its own worktree (fleet/plans/chat-worktrees.md, phase 2).
import { useState } from 'react'
import { Check, ChevronDown, Copy, Folder, GitBranchPlus } from 'lucide-react'
import { useAppStore } from '@/store'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { canBranchChatWorktree } from './chat-worktree-launch'
import { useChatIsEmpty } from './chat-empty-registry'
import { moveChatToOwnWorktree } from './move-chat-to-worktree'

/** True while the footer should show the menu instead of the plain copy chip. */
export function useChatWorkspaceMenuShown(
  terminalTabId: string,
  worktreeId: string | undefined,
  isWorking: boolean
): boolean {
  const empty = useChatIsEmpty(terminalTabId)
  const canBranch = useAppStore((state) =>
    worktreeId ? canBranchChatWorktree(state, worktreeId) : false
  )
  return empty && !isWorking && canBranch
}

export function ChatWorkspaceMenu({
  terminalTabId,
  label,
  className,
  textClassName,
  onCopy
}: {
  terminalTabId: string
  /** The folder name the chip shows. */
  label: string
  className: string
  textClassName: string
  onCopy: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [moving, setMoving] = useState(false)
  const move = (): void => {
    setMoving(true)
    void moveChatToOwnWorktree(terminalTabId).finally(() => setMoving(false))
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
        <DropdownMenuItem onSelect={move}>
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
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onCopy}>
          <Copy className="size-3.5" aria-hidden />
          {t('fleet.chatWorktrees.copyName', 'Copy folder name')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
