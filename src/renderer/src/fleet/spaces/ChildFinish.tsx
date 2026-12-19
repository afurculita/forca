// Forca fork: a child row's state word and its finishing button (fleet/plans/child-workspaces.md,
// steps 2 to 4). Merge opens the merge preview; Create PR opens the child's Checks panel; Done
// closes a folder child's tabs and takes it off the list (its files are never touched).
import React, { useState } from 'react'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { Button } from '@/components/ui/button'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger
} from '@/components/ui/context-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { runWorktreeDelete } from '@/components/sidebar/workspace-actions/deletion/delete-worktree-flow'
import { finishCount, type ChildKind, type ChildStatus, type ChildWord } from './child-finish'
import { MergePreviewButton, requestMergePreview, type FinishPlace } from './MergePreview'
import { useChildStates } from './child-state-store'
import {
  commitAndCreatePr,
  finishFolderChild,
  openCreatePr,
  removeFromList,
  throwAwayChild,
  wasMadeAsChild
} from './child-cleanup'

function wordText(word: ChildWord, t: Translate): string {
  switch (word.kind) {
    case 'needs-you':
      return t('fleet.childWorkspaces.word.needsYou', 'Needs you')
    case 'working':
      return t('fleet.childWorkspaces.word.working', 'Working')
    case 'to-merge':
      return t('fleet.childWorkspaces.word.toMerge', '{{count}} to merge', { count: word.count })
    case 'edits-to-merge':
      return t('fleet.childWorkspaces.word.editsToMerge', 'Edits to merge')
    case 'commits':
      return word.count === 1
        ? t('fleet.childWorkspaces.word.commit', '1 commit')
        : t('fleet.childWorkspaces.word.commits', '{{count}} commits', { count: word.count })
    case 'edits':
      return t('fleet.childWorkspaces.word.edits', 'Edits')
    case 'pr-open':
      return t('fleet.childWorkspaces.word.prOpen', 'PR open')
    case 'pr-merged':
      return t('fleet.childWorkspaces.word.prMerged', 'PR merged')
    case 'done':
      return t('fleet.childWorkspaces.word.done', 'Done')
  }
}

export function finishText(status: ChildStatus, t: Translate, count: number | null): string {
  const label = (() => {
    switch (status.finish) {
      case 'merge':
        return t('fleet.childWorkspaces.finish.merge', 'Merge')
      case 'create-pr':
        return status.commitFirst
          ? t('fleet.childWorkspaces.finish.commitCreatePr', 'Commit and create PR')
          : t('fleet.childWorkspaces.finish.createPr', 'Create PR')
      case 'done':
        return t('fleet.childWorkspaces.finish.done', 'Done')
      case 'remove':
        return t('fleet.childWorkspaces.finish.remove', 'Remove')
      case null:
        return ''
    }
  })()
  return count !== null ? `${label} · ${count}` : label
}

export async function runFinish(status: ChildStatus, childId: string): Promise<void> {
  if (status.finish === 'create-pr') {
    await (status.commitFirst ? commitAndCreatePr(childId) : Promise.resolve(openCreatePr(childId)))
  } else if (status.finish === 'done') {
    await finishFolderChild(childId)
  } else if (status.finish === 'remove') {
    // A merged PR's worktree goes the usual way, with its usual questions.
    runWorktreeDelete(childId)
  }
}

/** The word on the right of a child row; the waiting colour when the agent needs you. */
export function ChildWordLabel({ status }: { status: ChildStatus }): React.JSX.Element | null {
  const t = useTranslate()
  if (!status.word) {
    return null
  }
  return (
    <span
      data-forca-child-word={status.word.kind}
      className={cn(
        'shrink-0 text-[11px] whitespace-nowrap tabular-nums',
        status.word.kind === 'needs-you' ? 'text-agent-question' : 'text-muted-foreground'
      )}
    >
      {wordText(status.word, t)}
    </span>
  )
}

/** The finishing button: Merge (opens the preview), Create PR, Done or Remove. The pane head
 *  shows it with the count ("Merge · 3"). */
export function ChildFinishButton({
  status,
  childId,
  withCount = false,
  place = 'row'
}: {
  status: ChildStatus
  childId: string
  withCount?: boolean
  place?: FinishPlace
}): React.JSX.Element | null {
  const t = useTranslate()
  const finish = status.finish
  if (!finish) {
    return null
  }
  const label = finishText(status, t, withCount ? finishCount(status) : null)
  if (finish === 'merge') {
    // Merge opens the preview first (step 3); it says "Still working" while the agent runs.
    return (
      <MergePreviewButton
        childId={childId}
        busy={status.busy === true}
        label={label}
        place={place}
      />
    )
  }
  return (
    <button
      type="button"
      data-forca-child-finish={finish}
      disabled={status.busy === true}
      onClick={() => void runFinish(status, childId)}
      className="h-5 shrink-0 rounded border border-border px-1.5 text-[11px] whitespace-nowrap text-foreground/85 hover:bg-background hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60"
    >
      {label}
    </button>
  )
}

/** "Throw away" asks once when work would be lost. */
function ThrowAwayDialog({
  open,
  onOpenChange,
  childId,
  name
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  childId: string
  name: string
}): React.JSX.Element {
  const t = useTranslate()
  const git = useChildStates((state) => state.states[childId])
  const commits = git?.commits ?? 0
  const lost =
    commits > 0
      ? commits === 1
        ? t('fleet.childWorkspaces.throwAway.oneCommit', '1 commit will be lost.')
        : t('fleet.childWorkspaces.throwAway.commits', '{{count}} commits will be lost.', {
            count: commits
          })
      : t('fleet.childWorkspaces.throwAway.edits', 'Its uncommitted edits will be lost.')
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm" data-forca-throw-away={childId}>
        <DialogHeader>
          <DialogTitle>
            {t('fleet.childWorkspaces.throwAway.title', 'Throw away {{name}}?', { name })}
          </DialogTitle>
          <DialogDescription>{lost}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            {t('fleet.childWorkspaces.preview.cancel', 'Cancel')}
          </Button>
          <Button
            variant="destructive"
            size="sm"
            data-forca-throw-away-confirm=""
            onClick={() => {
              onOpenChange(false)
              void throwAwayChild(childId)
            }}
          >
            {t('fleet.childWorkspaces.throwAway.confirm', 'Throw away')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Right-click on a child row: its finishing action, and Throw away (a child Forca made) or
 *  Remove from list (a folder, or a workspace moved under this one). */
export function ChildRowMenu({
  childId,
  name,
  status,
  kind,
  children
}: {
  childId: string
  name: string
  status: ChildStatus
  kind: ChildKind
  children: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const [confirming, setConfirming] = useState(false)
  const canThrowAway = kind !== 'folder' && wasMadeAsChild(childId)
  const throwAway = (): void => {
    const git = useChildStates.getState().states[childId]
    if (git && git.commits === 0 && git.edits === 0) {
      void throwAwayChild(childId)
    } else {
      setConfirming(true)
    }
  }
  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
        <ContextMenuContent data-forca-child-menu={childId}>
          {status.finish ? (
            <ContextMenuItem
              disabled={status.busy === true && status.finish !== 'merge'}
              onSelect={() =>
                status.finish === 'merge'
                  ? requestMergePreview(childId, 'row')
                  : void runFinish(status, childId)
              }
            >
              {finishText(status, t, null)}
            </ContextMenuItem>
          ) : null}
          {canThrowAway ? (
            <ContextMenuItem
              variant="destructive"
              data-forca-child-throw-away=""
              onSelect={throwAway}
            >
              {t('fleet.childWorkspaces.throwAway.confirm', 'Throw away')}
            </ContextMenuItem>
          ) : (
            <ContextMenuItem
              data-forca-child-remove-from-list=""
              onSelect={() => void removeFromList(childId)}
            >
              {t('fleet.childWorkspaces.removeFromList', 'Remove from list')}
            </ContextMenuItem>
          )}
        </ContextMenuContent>
      </ContextMenu>
      <ThrowAwayDialog
        open={confirming}
        onOpenChange={setConfirming}
        childId={childId}
        name={name}
      />
    </>
  )
}

/** The parent row's chip: "1 to finish", in the waiting colour when a child needs you. */
export function ParentFinishChip({
  count,
  waiting
}: {
  count: number
  waiting: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  if (count === 0 && !waiting) {
    return null
  }
  return (
    <span
      data-forca-parent-finish={count}
      className={cn(
        'shrink-0 rounded px-1 text-[10.5px] whitespace-nowrap tabular-nums',
        waiting ? 'bg-agent-question/15 text-agent-question' : 'bg-muted text-muted-foreground'
      )}
    >
      {count > 0
        ? t('fleet.childWorkspaces.toFinish', '{{count}} to finish', { count })
        : t('fleet.childWorkspaces.word.needsYou', 'Needs you')}
    </span>
  )
}
