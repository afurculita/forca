// Forca fork: the merge preview (fleet/plans/child-workspaces.md, step 3). "Merge" on a child row
// opens it: what the merge brings (commits, files, lines), and when something is in the way, the
// one button that settles it. Enter runs the main button, Esc closes.
import React, { useEffect, useState } from 'react'
import { create } from 'zustand'
import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { findKnownWorktreeById } from '@/store/slices/worktrees/listing/detected-worktree-meta'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { readIpcErrorDetail } from '@/runtime/errors/ipc-error'
import { sendMessageToAgent } from '@/lib/agent-session/messaging/agent-message-send'
import { launchAgentInNewTabWithOutcome } from '@/lib/agent-session/launch/new-tab/launch-agent-in-new-tab'
import { resolveDefaultAgentForWorktreeNewTab } from '@/lib/agent-session/launch/shortcuts/agent-tab-shortcuts'
import { detectLanguage } from '../../../../shared/editor-language/editor-language-detect'
import { createNonSecureContextUuid } from '../../../../shared/identifiers/non-secure-context-uuid'
import {
  mergeIntoParent,
  mergeParentOf,
  previewMerge
} from '../chat-worktrees/merge-into-parent-action'
import {
  fixConflictsPrompt,
  mergeBlock,
  type MergeBlock,
  type ReadyPreview
} from './merge-preview-model'

// The commit subjects shown before "+N more".
const SHOWN_COMMITS = 5

type Loaded = { kind: 'loading' } | { kind: 'ready'; preview: ReadyPreview } | { kind: 'none' }

/** Sends the fix-up to the child's chat, or starts a chat there when it has none. */
async function askAgentToFix(childId: string, preview: ReadyPreview): Promise<void> {
  const state = useAppStore.getState()
  const prompt = fixConflictsPrompt(preview.parentBranch, preview.conflicts)
  const session = (state.unifiedTabsByWorktree[childId] ?? []).find(
    (tab) => tab.contentType === 'agent-session'
  )
  activateAndRevealWorkspace(childId)
  if (session) {
    await sendMessageToAgent({
      worktreeId: childId,
      target: { kind: 'structured-session', sessionId: session.entityId },
      prompt
    })
    return
  }
  const agent = await resolveDefaultAgentForWorktreeNewTab(useAppStore.getState, childId)
  if (!agent) {
    return
  }
  launchAgentInNewTabWithOutcome({
    requestId: createNonSecureContextUuid(),
    agent,
    worktreeId: childId,
    prompt,
    promptDelivery: 'submit-after-ready'
  })
}

/** Opens one file's change in the diff view, in the child. */
function openFileDiff(childId: string, preview: ReadyPreview, file: ReadyPreview['files'][number]) {
  const parent = mergeParentOf(useAppStore.getState(), childId)
  if (!parent) {
    return
  }
  activateAndRevealWorkspace(childId)
  useAppStore
    .getState()
    .openBranchDiff(childId, parent.childPath, file, preview.compare, detectLanguage(file.path))
}

function useMergePreview(childId: string, open: boolean): Loaded {
  const [loaded, setLoaded] = useState<Loaded>({ kind: 'loading' })
  useEffect(() => {
    if (!open) {
      return
    }
    let live = true
    setLoaded({ kind: 'loading' })
    previewMerge(childId)
      .then((preview) => {
        if (live) {
          setLoaded(preview?.ok ? { kind: 'ready', preview } : { kind: 'none' })
        }
      })
      .catch((error: unknown) => {
        if (live) {
          setLoaded({ kind: 'none' })
          toast.error(readIpcErrorDetail(error) ?? String(error))
        }
      })
    return () => {
      live = false
    }
  }, [childId, open])
  return loaded
}

function MergePreviewBody({
  childId,
  childName,
  parentName,
  parentId,
  busy,
  loaded,
  close
}: {
  childId: string
  childName: string
  parentName: string
  parentId: string
  busy: boolean
  loaded: Loaded
  close: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const title = t('fleet.childWorkspaces.preview.title', 'Merge {{child}} into {{parent}}', {
    child: childName,
    parent: parentName
  })
  if (loaded.kind !== 'ready') {
    return (
      <div className="space-y-1 p-3">
        <div className="text-[13px] font-medium">{title}</div>
        <div className="text-[12px] text-muted-foreground">
          {loaded.kind === 'loading'
            ? t('fleet.childWorkspaces.preview.reading', 'Reading the changes…')
            : t('fleet.childWorkspaces.preview.nothing', 'Nothing to merge.')}
        </div>
      </div>
    )
  }
  const { preview } = loaded
  const block = mergeBlock(preview, busy)
  const run = async (): Promise<void> => {
    close()
    if (block === 'open-parent') {
      activateAndRevealWorkspace(parentId)
    } else if (block === 'ask-agent') {
      await askAgentToFix(childId, preview).catch((error: unknown) => {
        toast.error(readIpcErrorDetail(error) ?? String(error))
      })
    } else if (block === 'commit-and-merge') {
      await mergeIntoParent(childId, { commitMessage: childName })
    } else if (block === null) {
      await mergeIntoParent(childId)
    }
  }
  return (
    <div className="flex max-h-[min(70vh,520px)] flex-col" data-forca-merge-preview={childId}>
      <div className="space-y-0.5 border-b border-border/60 p-3">
        <div className="text-[13px] font-medium">{title}</div>
        <div className="text-[12px] text-muted-foreground tabular-nums" data-forca-merge-counts>
          {[
            preview.commitCount === 1
              ? t('fleet.childWorkspaces.preview.commit', '1 commit')
              : t('fleet.childWorkspaces.preview.commits', '{{count}} commits', {
                  count: preview.commitCount
                }),
            preview.fileCount === 1
              ? t('fleet.childWorkspaces.preview.file', '1 file')
              : t('fleet.childWorkspaces.preview.files', '{{count}} files', {
                  count: preview.fileCount
                }),
            `+${preview.added} −${preview.removed}`
          ].join(' · ')}
        </div>
      </div>
      <div className="scrollbar-sleek min-h-0 flex-1 space-y-2 overflow-y-auto p-3 text-[12px]">
        {preview.commits.length > 0 ? (
          <ul className="space-y-0.5">
            {preview.commits.slice(0, SHOWN_COMMITS).map((commit) => (
              <li key={commit.oid} className="truncate">
                {commit.subject}
              </li>
            ))}
            {preview.commitCount > SHOWN_COMMITS ? (
              <li className="text-muted-foreground">
                {t('fleet.childWorkspaces.preview.more', '+{{count}} more', {
                  count: preview.commitCount - SHOWN_COMMITS
                })}
              </li>
            ) : null}
          </ul>
        ) : null}
        {preview.files.length > 0 ? (
          <ul className="space-y-px">
            {preview.files.map((file) => (
              <li key={file.path}>
                <button
                  type="button"
                  data-forca-merge-file={file.path}
                  onClick={() => {
                    close()
                    openFileDiff(childId, preview, file)
                  }}
                  className="flex w-full min-w-0 items-center gap-2 rounded px-1 py-0.5 text-left hover:bg-accent focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <span className="min-w-0 flex-1 truncate font-mono text-[11.5px]">
                    {file.path}
                  </span>
                  <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                    +{file.added ?? 0} −{file.removed ?? 0}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <BlockNote block={block} preview={preview} parentName={parentName} />
      </div>
      <div className="flex justify-end gap-2 border-t border-border/60 p-2">
        <Button size="xs" variant="ghost" onClick={close}>
          {t('fleet.childWorkspaces.preview.cancel', 'Cancel')}
        </Button>
        <Button
          size="xs"
          data-forca-merge-run={block ?? 'merge'}
          disabled={block === 'still-working'}
          onClick={() => void run()}
          autoFocus
        >
          {runLabel(block, parentName, t)}
        </Button>
      </div>
    </div>
  )
}

function runLabel(
  block: MergeBlock,
  parentName: string,
  t: ReturnType<typeof useTranslate>
): string {
  switch (block) {
    case 'still-working':
      return t('fleet.childWorkspaces.preview.stillWorking', 'Still working')
    case 'open-parent':
      return t('fleet.childWorkspaces.preview.openParent', 'Open {{name}}', { name: parentName })
    case 'ask-agent':
      return t('fleet.childWorkspaces.preview.askAgent', 'Ask the agent to fix it')
    case 'commit-and-merge':
      return t('fleet.childWorkspaces.preview.commitAndMerge', 'Commit and merge')
    case null:
      return t('fleet.childWorkspaces.preview.merge', 'Merge into {{name}}', { name: parentName })
  }
}

/** Says what is in the way, in one line, with the files. */
function BlockNote({
  block,
  preview,
  parentName
}: {
  block: MergeBlock
  preview: ReadyPreview
  parentName: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const files = (list: readonly string[]): string => list.slice(0, 5).join(', ')
  let text: string | null = null
  if (block === 'open-parent') {
    text = t(
      'fleet.childWorkspaces.preview.parentEdits',
      '{{name}} has edits in {{files}}. Commit them first.',
      {
        name: parentName,
        files: files(preview.parentClash)
      }
    )
  } else if (block === 'ask-agent') {
    text = t('fleet.childWorkspaces.preview.clash', 'These files clash with {{name}}: {{files}}', {
      name: parentName,
      files: files(preview.conflicts)
    })
  } else if (block === 'commit-and-merge') {
    text = t('fleet.childWorkspaces.preview.notCommitted', 'Not committed yet: {{files}}', {
      files: files(preview.childEdits)
    })
  }
  if (!text) {
    return null
  }
  return (
    <p data-forca-merge-block={block} className="rounded bg-muted px-2 py-1.5 text-[12px]">
      {text}
    </p>
  )
}

type PreviewNames = { child: string; parent: string; parentId: string }

function namesFor(childId: string): PreviewNames {
  const state = useAppStore.getState()
  const parent = mergeParentOf(state, childId)
  return {
    child: findKnownWorktreeById(state, childId)?.displayName ?? '',
    parent: parent?.parentName ?? '',
    parentId: parent?.parentId ?? ''
  }
}

/** Where a finishing button sits: a child row, a child's pane head, or a task page's Work panel. */
export type FinishPlace = 'row' | 'head' | 'task'

/**
 * A request to open one child's preview from elsewhere (the row's right-click menu). It carries the
 * names read as it opens, so the button shows it without copying it into its own state.
 */
const useMergePreviewRequest = create<{ key: string | null; names: PreviewNames | null }>(() => ({
  key: null,
  names: null
}))

export function requestMergePreview(childId: string, place: FinishPlace): void {
  useMergePreviewRequest.setState({ key: `${place}:${childId}`, names: namesFor(childId) })
}

const NO_NAMES: PreviewNames = { child: '', parent: '', parentId: '' }

// How many Merge buttons of each key are on screen, so a menu can open the preview at one.
const mountedButtons = new Map<string, number>()

function trackButton(key: string): () => void {
  mountedButtons.set(key, (mountedButtons.get(key) ?? 0) + 1)
  return () => {
    const left = (mountedButtons.get(key) ?? 1) - 1
    if (left > 0) {
      mountedButtons.set(key, left)
    } else {
      mountedButtons.delete(key)
    }
  }
}

const PLACES: readonly FinishPlace[] = ['row', 'head', 'task']

/** Opens the child's preview at a Merge button on screen. False when none is. */
export function openMergePreviewOnScreen(childId: string): boolean {
  const place = PLACES.find((entry) => mountedButtons.has(`${entry}:${childId}`))
  if (!place) {
    return false
  }
  requestMergePreview(childId, place)
  return true
}

/** The Merge button in a child row or a child's pane head, which opens the preview. */
export function MergePreviewButton({
  childId,
  busy,
  label,
  place
}: {
  childId: string
  busy: boolean
  label: string
  place: FinishPlace
}): React.JSX.Element {
  const key = `${place}:${childId}`
  useEffect(() => trackButton(key), [key])
  // Open while it holds names: its own click, or a request from the row's menu.
  const [own, setOwn] = useState<PreviewNames | null>(null)
  const asked = useMergePreviewRequest((state) => (state.key === key ? state.names : null))
  const shown = own ?? asked
  const open = shown !== null
  const names = shown ?? NO_NAMES
  const loaded = useMergePreview(childId, open)
  const close = (): void => {
    setOwn(null)
    if (useMergePreviewRequest.getState().key === key) {
      useMergePreviewRequest.setState({ key: null, names: null })
    }
  }
  const onOpenChange = (next: boolean): void => {
    // Read once as it opens: the names don't change while the preview is up.
    if (next) {
      setOwn(namesFor(childId))
    } else {
      close()
    }
  }
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-forca-child-finish="merge"
          data-forca-finish-place={place}
          className={cn(
            'h-5 shrink-0 rounded border border-border px-1.5 text-[11px] text-foreground/85 hover:bg-background hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none',
            busy && 'opacity-60'
          )}
        >
          {label}
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="right"
        align="start"
        tone="panel"
        className="w-80"
        // The main button takes focus once the changes are read, so Enter runs it, not a file.
        onOpenAutoFocus={(event) => event.preventDefault()}
        // A menu that asked for it hands focus back as it closes; only a click outside or Esc
        // closes the preview.
        onFocusOutside={(event) => event.preventDefault()}
      >
        <MergePreviewBody
          childId={childId}
          childName={names.child}
          parentName={names.parent}
          parentId={names.parentId}
          busy={busy}
          loaded={loaded}
          close={close}
        />
      </PopoverContent>
    </Popover>
  )
}
