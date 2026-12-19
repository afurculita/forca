// Forca fork: a child row's state word and its finishing button (fleet/plans/child-workspaces.md,
// step 2). Merge opens the merge preview (step 3); Create PR opens Source Control in the child; Done takes a
// folder child off the list (its files are never touched).
import React from 'react'
import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { readIpcErrorDetail } from '@/runtime/errors/ipc-error'
import type { ChildFinish, ChildStatus, ChildWord } from './child-finish'
import { MergePreviewButton } from './MergePreview'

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

function finishText(finish: ChildFinish, t: Translate): string {
  switch (finish) {
    case 'merge':
      return t('fleet.childWorkspaces.finish.merge', 'Merge')
    case 'create-pr':
      return t('fleet.childWorkspaces.finish.createPr', 'Create PR')
    case 'done':
      return t('fleet.childWorkspaces.finish.done', 'Done')
  }
}

async function runFinish(finish: ChildFinish, childId: string): Promise<void> {
  const store = useAppStore.getState()
  if (finish === 'create-pr') {
    // The child's own Source Control panel holds the Create PR flow.
    activateAndRevealWorkspace(childId)
    store.setRightSidebarOpen(true)
    store.setRightSidebarTab('source-control')
    return
  }
  try {
    await store.updateWorktreeLineage(childId, { noParent: true })
  } catch (error) {
    toast.error(readIpcErrorDetail(error) ?? String(error))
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

/** The row's finishing button: Merge, Create PR or Done. */
export function ChildFinishButton({
  status,
  childId
}: {
  status: ChildStatus
  childId: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const finish = status.finish
  if (!finish) {
    return null
  }
  if (finish === 'merge') {
    // Merge opens the preview first (step 3); it says "Still working" while the agent runs.
    return (
      <MergePreviewButton
        childId={childId}
        busy={status.busy === true}
        label={finishText(finish, t)}
      />
    )
  }
  return (
    <button
      type="button"
      data-forca-child-finish={finish}
      disabled={status.busy === true}
      onClick={() => void runFinish(finish, childId)}
      className="h-5 shrink-0 rounded border border-border px-1.5 text-[11px] text-foreground/85 hover:bg-background hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60"
    >
      {finishText(finish, t)}
    </button>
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
