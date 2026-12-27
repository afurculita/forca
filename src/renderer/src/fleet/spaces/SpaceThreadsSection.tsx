import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { LoaderCircle, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { projectGroupIdFromRepoId } from '../../../../shared/folder-workspaces/folder-workspace-worktree'
import { THREAD_HOME_GROUP_PREFIX } from '../../../../shared/folder-workspaces/thread-home'
import { getWorktreeHostIdentity } from '../../../../shared/worktree/host-qualified-identity'
import { isBotHome } from '../../../../shared/bots/workspaces/bot-homes'
import { physicalWorkspaceOf } from '../../../../shared/workspace/identity/person-workspace-key'
import { folderWorkspaceKey } from '../../../../shared/workspace/identity/workspace-scope'
import { chatPaneKey } from '../../../../shared/agent-session/view/structured-agent-session-projection'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../shared/execution-host/execution-host'
import { isTerminalLeafId, makePaneKey } from '../../../../shared/workspace-layout/stable-pane-id'
import type { Worktree } from '../../../../shared/worktree/types'
import { useStructuredChatTabNames } from '@/runtime/native-chat/naming/structured-chat-name-observation'
import { watchChatOpenIntent } from '@/lib/agent-session/open/chat-open-intent'
import { cancelPendingBotThreadOpen } from '@/lib/agent-session/open/bot-thread-open-lifecycle'
import { useBots } from '@/lib/bot-catalog'
import { useBotGroups } from '@/lib/bot-group-list'
import { findBotByWorkspace } from '@/lib/bots/workspaces/bot-workspace'
import { selectFolderAncestorsByIdentity } from '@/components/bots/workspaces/use-worktree-bot'
import { useRuntimeStatusByEnvironmentId } from '@/store/slices/runtime-status/views/use-runtime-status-view'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store'
import {
  captureWorkspaceSelection,
  isWorkspaceSelected
} from '@/lib/workspace/ownership/active-workspace-host'
import { getResolvedExecutionHostIdForWorktree } from '@/lib/workspace/ownership/resolved-worktree-execution-host'
import { useConfirmationDialog } from '@/lib/confirmation/confirmation-dialog-context'
import { selectFrontTab } from '@/store/slices/tabs/active-tab-selection'
import { useAppStoreEntry, useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { useAllAgentPaneThreads } from '@/components/activity/threads/use-agent-pane-threads'
import { useActivityThreadActionBindings } from '@/components/activity/thread-list/use-activity-thread-action-bindings'
import { ThreadDoneButton, ThreadCard } from '@/components/sidebar/threads/ThreadCard'
import { ThreadMenu } from '@/components/sidebar/threads/ThreadMenu'
import { ThreadList } from '@/components/sidebar/threads/ThreadList'
import { useDeleteThread } from '@/components/sidebar/threads/use-delete-thread'
import { useThreadHistory, type SidebarThread } from '@/components/sidebar/threads/thread-history'
import {
  createThreadOwnerChangeCheck,
  startThread
} from '@/components/sidebar/threads/start-thread'
import { placeUntitledChat, sidebarThreads } from '@/components/sidebar/threads/sidebar-threads'
import type { SpaceId } from './spaces-model'
import type { SpaceWorkspace } from './space-workspaces'
import { useSpaces } from './spaces-store'
import { workspaceForNewChat } from './space-actions'
import { SIDEBAR_COUNT } from './sidebar-look'
import { threadLink } from '../forca-url/forca-url-thread'

const loadReopener = () => import('@/components/sidebar/threads/reopen-thread')

// An owner move can outlive the section while Settings is open.
const moves = new Map<string, { forget: () => void }>()
const noBulkThreads: SidebarThread[] = []

/**
 * Forca fork: upstream's Threads list, narrowed to the space on screen (all its workspaces).
 * Only one thread history may be mounted: upstream's Threads section is not drawn in spaces mode,
 * and this one is not drawn while hidden. Its output is filtered, never its input, so threads of
 * other spaces are not saved as closed.
 */
export function SpaceThreadsSection({
  space,
  workspaces,
  label
}: {
  space: SpaceId
  workspaces: readonly SpaceWorkspace[]
  label: (children: React.ReactNode) => React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const profile = useAppStoreKey('activeOrcaProfileId')
  const { allThreads, storeData } = useAllAgentPaneThreads({ inbox: true })
  const listRef = useRef<HTMLDivElement>(null)
  // Copied from components/sidebar/threads/SidebarThreads.tsx:86-139 (front tab and isBotWorkspace).
  const front = useAppStoreFields(
    [
      'activeView',
      'activeWorkspaceKey',
      'activeWorktreeId',
      'activeGroupIdByWorktree',
      'groupsByWorktree',
      'unifiedTabsByWorktree'
    ],
    selectFrontTab
  )
  const terminalId = front?.contentType === 'terminal' ? front.entityId : null
  const leaf = useAppStoreEntry(
    'terminalLayoutsByTabId',
    terminalId,
    (layout) => layout?.activeLeafId
  )
  const bots = useBots()
  const groups = useBotGroups()
  const statuses = useRuntimeStatusByEnvironmentId()
  const ancestors = useAppStoreFields(
    [
      'worktreesByRepo',
      'worktreeLineageById',
      'crossStoreLineageByStoreKey',
      'ownLineageInstallationId',
      'removedRuntimeEnvironmentIds',
      'pendingSidebarParents',
      'workspaceLineageByChildKey',
      'folderWorkspaces'
    ],
    (state) => selectFolderAncestorsByIdentity(state, statuses)
  )
  const botsByHomeFolder = useMemo(() => Map.groupBy(bots, (bot) => bot.folderWorkspaceId), [bots])
  const groupHomes = useMemo(
    () => new Set<string>(groups.map((group) => folderWorkspaceKey(group.folderWorkspaceId))),
    [groups]
  )
  const isBotWorkspace = useCallback(
    (workspace: Worktree) =>
      Boolean(
        findBotByWorkspace(bots, workspace.id, workspace.hostId) ||
        groupHomes.has(physicalWorkspaceOf(workspace.id)) ||
        (bots.length > 0 &&
          ancestors
            .get(getWorktreeHostIdentity(workspace))
            ?.some((folder) =>
              botsByHomeFolder.get(folder.id)?.some((bot) => isBotHome(folder, bot))
            ))
      ),
    [bots, botsByHomeFolder, groupHomes, ancestors]
  )
  const names = useStructuredChatTabNames()
  const live = useMemo(
    () =>
      sidebarThreads(
        { allThreads, storeData },
        names,
        t('threads.untitled', 'New thread'),
        isBotWorkspace
      ),
    [allThreads, storeData, names, t, isBotWorkspace]
  )
  const history = useThreadHistory(live, storeData, isBotWorkspace, allThreads)
  const ids = useMemo(() => new Set(workspaces.map((workspace) => workspace.id)), [workspaces])
  const shown = useMemo(() => {
    const inSpace = (list: readonly SidebarThread[]): SidebarThread[] =>
      list.filter((thread) => ids.has(thread.worktree.id))
    return {
      threads: inSpace(history.threads),
      doneThreads: inSpace(history.doneThreads),
      closed: {
        threads: inSpace(history.closed.threads),
        doneThreads: inSpace(history.closed.doneThreads)
      }
    }
  }, [ids, history.threads, history.doneThreads, history.closed])
  const count = shown.threads.length + shown.closed.threads.length
  const empty =
    count + shown.doneThreads.length + shown.closed.doneThreads.length === 0 && history.ready

  // Copied from SidebarThreads.tsx:153-293 (delete, selection, launch and open), minus the fold.
  const reopen = useRef<AbortController | null>(null)
  const confirm = useConfirmationDialog()
  const { deleting, deleteThread } = useDeleteThread(history, () => reopen.current?.abort())
  const focusAfterMove = useRef<HTMLButtonElement | null>(null)
  useEffect(() => {
    const previous = focusAfterMove.current
    focusAfterMove.current = null
    if (previous && !previous.isConnected && document.activeElement === document.body) {
      const target =
        listRef.current?.querySelector<HTMLButtonElement>(
          '[data-thread-target][aria-expanded]:enabled'
        ) ?? listRef.current?.querySelector<HTMLButtonElement>('[data-thread-target]')
      target?.focus()
    }
  }, [shown])
  const launchKey = terminalId && `launch-${terminalId}`
  const selectedKey =
    front?.contentType === 'agent-session'
      ? chatPaneKey(front.entityId)
      : launchKey && history.records.get(launchKey)
        ? launchKey
        : terminalId && leaf && isTerminalLeafId(leaf)
          ? makePaneKey(terminalId, leaf)
          : undefined
  const { selectThread, markThreadRead } = useActivityThreadActionBindings({
    visibleThreads: noBulkThreads,
    markAllReadThreads: noBulkThreads,
    acknowledgeAgents: storeData.acknowledgeAgents,
    unacknowledgeAgents: storeData.unacknowledgeAgents
  })
  const [busy, setBusy] = useState(false)
  const pending = useRef<AbortController | null>(null)
  const cancelLaunch = useCallback(() => {
    pending.current?.abort()
    pending.current = null
    setBusy(false)
  }, [])
  // Starts in this space's workspace in use, else the one used last; never upstream's Home.
  const launch = async (): Promise<void> => {
    const target = workspaceForNewChat(space)
    if (pending.current || !target) {
      return
    }
    reopen.current?.abort()
    const hostId =
      getResolvedExecutionHostIdForWorktree(useAppStore.getState(), target) ??
      LOCAL_EXECUTION_HOST_ID
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    useSpaces.getState().enter(space, target, Date.now())
    cancelPendingBotThreadOpen()
    const intent = watchChatOpenIntent()
    await startThread({ id: target, hostId }, () => controller.signal.aborted || intent.moved())
      .catch((error) => {
        if (!controller.signal.aborted && !intent.moved()) {
          toast.error(
            error instanceof Error ? error.message : t('threads.error', 'Could not start thread')
          )
        }
      })
      .finally(() => {
        intent.stop()
        if (pending.current === controller) {
          pending.current = null
          setBusy(false)
        }
      })
  }
  useEffect(
    () => () => {
      cancelLaunch()
      reopen.current?.abort()
    },
    [profile, cancelLaunch]
  )
  const open = useMemo(
    () => (thread: SidebarThread) => {
      cancelLaunch()
      reopen.current?.abort()
      const saved = thread.saved
      if (saved?.pendingClose) {
        toast.error(
          t('threads.stopUnconfirmed', 'Could not confirm the agent stopped. Retry Delete thread.')
        )
        return
      }
      if (saved) {
        cancelPendingBotThreadOpen()
        const intent = watchChatOpenIntent()
        const controller = new AbortController()
        reopen.current = controller
        const initial = useAppStore.getState()
        const selection = captureWorkspaceSelection(initial)
        const tab = selectFrontTab(initial)?.id
        const stale = createThreadOwnerChangeCheck(saved.host)
        const cancelled = () => controller.signal.aborted || stale()
        void loadReopener()
          .then(({ reopenThread }) =>
            cancelled() || intent.moved() || selectFrontTab(useAppStore.getState())?.id !== tab
              ? undefined
              : reopenThread(saved, cancelled, controller.signal, confirm)
          )
          .finally(intent.stop)
          .catch((error) => {
            if (cancelled() || !isWorkspaceSelected(useAppStore.getState(), selection)) {
              return
            }
            toast.error(
              error instanceof Error
                ? error.message
                : t('threads.reopenError', 'Could not reopen thread')
            )
          })
        return
      }
      const host = selectThread(thread)
      if (thread.untitledChat && host) {
        placeUntitledChat(thread, host, moves)
      }
      if (thread.unread) {
        markThreadRead(thread)
      }
    },
    [selectThread, markThreadRead, t, cancelLaunch, confirm]
  )

  // Copied from SidebarThreads.tsx:337-393 (renderRow).
  const renderRow = (thread: SidebarThread): React.ReactNode => {
    const record = history.records.get(thread.paneKey)
    const groupId = projectGroupIdFromRepoId(thread.worktree.repoId)
    const home = groupId?.startsWith(THREAD_HOME_GROUP_PREFIX)
    const done = Boolean(record?.done || record?.archived)
    const action = done
      ? t('threads.reopen', 'Reopen thread')
      : t('threads.moveToDone', 'Move to Done')
    const editable = record && history.canEdit(record.key) && deleting !== record.key
    const canToggle =
      editable && !record.pendingClose && thread.paneKey !== `launch-${thread.tab.id}`
    const toggleDone = async () => {
      try {
        await history.setDone(thread.paneKey, !done)
      } catch {
        toast.error(t('threads.doneError', 'Could not save the thread status.'))
      }
    }
    const card = (
      <ThreadCard
        key={thread.paneKey}
        thread={thread}
        home={home}
        selected={selectedKey === thread.paneKey}
        open={open}
        action={
          canToggle ? (
            <ThreadDoneButton
              done={done}
              label={action}
              title={thread.paneTitle.trim()}
              onClick={(event) => {
                if (event.detail === 0 && document.activeElement === event.currentTarget) {
                  focusAfterMove.current = event.currentTarget
                }
                void toggleDone()
              }}
            />
          ) : null
        }
      />
    )
    return editable ? (
      <ThreadMenu
        key={record.key}
        link={threadLink(record, thread)}
        done={done}
        action={action}
        onToggle={canToggle ? toggleDone : undefined}
        disabled={!!deleting}
        onDelete={() => void deleteThread(thread)}
      >
        {card}
      </ThreadMenu>
    ) : (
      card
    )
  }

  const newLabel = t('fleet.spaces.sections.newThread', 'New thread in this space')
  return (
    <div data-forca-space-threads>
      {label(
        <>
          <span>{t('fleet.spaces.sections.threads', 'Threads')}</span>
          {count > 0 ? <span className={SIDEBAR_COUNT}>{count}</span> : null}
          <span className="ms-auto flex items-center gap-0.5">
            <button
              type="button"
              aria-label={newLabel}
              title={newLabel}
              disabled={busy}
              onClick={() => void launch()}
              className="grid size-5 place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-50"
            >
              {busy ? (
                <LoaderCircle className="size-3.5 animate-spin" />
              ) : (
                <Plus className="size-3.5" />
              )}
            </button>
          </span>
        </>
      )}
      {empty ? (
        <div className="px-2.5 py-1 text-[12px] text-muted-foreground">
          {t('fleet.spaces.sections.threadsEmpty', 'No threads in this space yet.')}
        </div>
      ) : history.ready ? (
        // Its own scroller, so the sticky Done header stays in reach.
        <div data-forca-space-thread-list className="flex max-h-96 min-h-0 flex-col pr-1">
          <ThreadList
            listRef={listRef}
            closed={shown.closed}
            threads={shown.threads}
            doneThreads={shown.doneThreads}
            selectedKey={selectedKey}
            renderRow={renderRow}
          />
        </div>
      ) : null}
    </div>
  )
}
