// Forca fork: quick commands at the foot of the left sidebar, moved there from the tab bar
// (fleet/plans/sidebar-commands.md). A big button runs the last command, its chevron slides up a
// searchable sheet of all of them, and running or failed runs get cards above the bar.
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { lazyWithRetry } from '@/app-shell/startup/lazy-with-retry'
import { useLatchedOpen } from '@/app-shell/root-surfaces/use-latched-open'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover'
import { useConfirmationDialog } from '@/components/dismiss/confirmation/confirmation-dialog-context'
import { useTabBarQuickCommandsShortcut } from '@/components/tab-bar/quick-commands/tab-bar-quick-commands-shortcut'
import { useQuickCommandEditorPresence } from '@/components/tab-bar/quick-commands/quick-command-editor-presence'
import { createTerminalQuickCommandDraft } from '@/components/terminal-quick-commands/terminal-quick-command-dialog-draft'
import { getTerminalQuickCommandHostPromptMaxLength } from '@/lib/terminal/quick-commands/terminal-quick-command-host-prompt-limit'
import { useShortcutKeyComboDetails } from '@/lib/keyboard/useShortcutLabel'
import type { HostedTerminalQuickCommand } from '@/lib/terminal/quick-commands/use-terminal-quick-command-hosts'
import { useRuntimeStatusByEnvironmentId } from '@/store/slices/runtime-status/views/use-runtime-status-view'
import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import {
  getRepoExecutionHostId,
  type ExecutionHostId
} from '../../../../shared/execution-host/execution-host'
import type { TerminalQuickCommand } from '../../../../shared/terminal/quick-commands/terminal-quick-command-types'
import { getRepoIdFromWorktreeId } from '../../../../shared/worktree/id'
import {
  commandRunHasCard,
  commandRunState,
  devAppKeysToStart,
  type CommandRunState
} from './command-runs-model'
import { listenForFinishedCommands, useCommandRuns } from './command-runs-store'
import { runSidebarCommand, startDevApps } from './command-run-actions'
import { useDevAppKeys, useDevApps } from './dev-apps-store'
import { useCommandRunOutput } from './use-command-run-output'
import { useSidebarCommands } from './use-sidebar-commands'
import { SidebarCommandSheet } from './SidebarCommandSheet'
import { SidebarRunBar } from './SidebarRunBar'
import { SidebarRunCards } from './SidebarRunCards'

const LazyTerminalQuickCommandDialog = lazyWithRetry(
  () =>
    import('@/components/terminal-quick-commands/TerminalQuickCommandDialog').then((module) => ({
      default: module.TerminalQuickCommandDialog
    })),
  { reloadKey: 'forca-sidebar-quick-command-dialog' }
)

type Editor = { mode: 'add' | 'edit'; command: TerminalQuickCommand; hostId: ExecutionHostId }

export function SidebarCommands(): React.JSX.Element | null {
  const worktreeId = useAppStoreKey('activeWorktreeId') ?? ''
  const commands = useSidebarCommands(worktreeId)
  const t = useTranslate()
  const confirm = useConfirmationDialog()
  const repos = useAppStoreKey('repos')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editor, setEditor] = useState<Editor | null>(null)
  const hasOpenedEditor = useLatchedOpen(editor !== null)
  useQuickCommandEditorPresence(worktreeId, editor !== null)
  const shortcut = useShortcutKeyComboDetails('tab.openQuickCommandsMenu')[0]

  const allRuns = useCommandRuns((state) => state.runs)
  useEffect(() => listenForFinishedCommands(), [])
  // A run whose tab was closed goes away with it.
  const liveTabIds = useAppStoreKey('tabsByWorktree', (byWorktree) =>
    (byWorktree[worktreeId] ?? []).map((tab) => tab.id).join('\n')
  )
  useEffect(() => {
    const live = new Set(liveTabIds.split('\n'))
    const { runs, keepOnly } = useCommandRuns.getState()
    const others = Object.values(runs).filter((run) => run.worktreeId !== worktreeId)
    keepOnly(new Set([...live, ...others.map((run) => run.tabId)]))
  }, [liveTabIds, worktreeId])
  // Every run of the project shows, whichever chat or workspace started it (dev apps serve all chats).
  const runs = useMemo(
    () =>
      commands.repoId
        ? Object.values(allRuns).filter(
            (run) => getRepoIdFromWorktreeId(run.worktreeId) === commands.repoId
          )
        : [],
    [allRuns, commands.repoId]
  )
  useCommandRunOutput(runs.some((run) => run.endedAt === null || !run.lastLine))
  const lastState = useMemo(() => {
    const latest = new Map<string, CommandRunState>()
    for (const run of [...runs].sort((a, b) => a.startedAt - b.startedAt)) {
      latest.set(run.commandKey, commandRunState(run))
    }
    return latest
  }, [runs])
  const cards = runs.filter(commandRunHasCard).sort((a, b) => a.startedAt - b.startedAt)
  const devAppKeys = useDevAppKeys(commands.repoId)
  const devAppEntries = useMemo(() => {
    const byKey = new Map(
      [...commands.repoCommands, ...commands.globalCommands].map((entry) => [entry.key, entry])
    )
    return devAppKeysToStart(devAppKeys, runs).flatMap((key) => byKey.get(key) ?? [])
  }, [commands.repoCommands, commands.globalCommands, devAppKeys, runs])

  const { refreshRemoteHost } = commands
  const openSheet = useCallback(
    (next: boolean): void => {
      setSheetOpen(next)
      if (next) {
        refreshRemoteHost()
      }
    },
    [refreshRemoteHost]
  )
  useTabBarQuickCommandsShortcut({
    isFocused: commands.repoId !== null,
    menuOpen: sheetOpen,
    onOpenChange: openSheet
  })

  const runtimeStatuses = useRuntimeStatusByEnvironmentId()
  const promptMaxLength = editor
    ? getTerminalQuickCommandHostPromptMaxLength(runtimeStatuses, editor.hostId)
    : undefined
  if (!commands.repoId) {
    return null
  }
  const run = (entry: HostedTerminalQuickCommand): void => {
    setSheetOpen(false)
    runSidebarCommand(entry, worktreeId, commands.groupId)
  }
  const startAllDevApps = (): void => {
    setSheetOpen(false)
    useDevApps.getState().setFolded(false)
    startDevApps(devAppEntries, worktreeId, commands.groupId)
  }
  const repoId = commands.repoId
  const add = (hostId: ExecutionHostId): void => {
    setSheetOpen(false)
    setEditor({
      mode: 'add',
      hostId,
      command: createTerminalQuickCommandDraft({ type: 'repo', repoId: commands.repoId ?? '' })
    })
  }
  const remove = async (entry: HostedTerminalQuickCommand): Promise<void> => {
    const confirmed = await confirm({
      title: t('common.delete', 'Delete'),
      description: [
        entry.command.label,
        t(
          'fleet.sidebarCommands.deleteHint',
          'This quick command will be removed from your saved list.'
        )
      ].join('\n'),
      confirmLabel: t('fleet.sidebarCommands.delete', 'Delete'),
      confirmVariant: 'destructive'
    })
    if (confirmed) {
      void useAppStore.getState().deleteTerminalQuickCommand(entry.hostId, entry.command.id)
    }
  }
  const { mostRecent } = commands
  const hasCommands = commands.repoCommands.length + commands.globalCommands.length > 0
  const firstHost = commands.hosts[0]?.hostId

  return (
    <div data-forca-sidebar-commands="" className="relative shrink-0 border-t border-border/60">
      <SidebarRunCards
        runs={cards}
        worktreeId={worktreeId}
        devAppsToStart={cards.some((card) => card.endedAt === null) ? devAppEntries.length : 0}
        onStartDevApps={startAllDevApps}
      />
      <Popover open={sheetOpen} onOpenChange={openSheet}>
        <PopoverAnchor asChild>
          <SidebarRunBar
            mostRecent={hasCommands ? mostRecent : null}
            lastState={mostRecent ? lastState.get(mostRecent.key) : undefined}
            shortcut={shortcut}
            sheetOpen={sheetOpen}
            onRun={run}
            onAdd={() => (firstHost ? add(firstHost) : undefined)}
            onToggleSheet={() => openSheet(!sheetOpen)}
          />
        </PopoverAnchor>
        <PopoverContent
          side="top"
          align="start"
          sideOffset={6}
          className="w-[calc(var(--radix-popover-trigger-width)-12px)] rounded-xl p-2 shadow-2xl"
        >
          <SidebarCommandSheet
            repoCommands={commands.repoCommands}
            globalCommands={commands.globalCommands}
            hosts={commands.hosts}
            hostLoadFailed={commands.hostLoadFailed}
            lastState={lastState}
            devAppKeys={devAppKeys}
            devAppsToStart={devAppEntries.length}
            onToggleDevApp={(entry) => useDevApps.getState().toggle(repoId, entry.key)}
            onStartDevApps={startAllDevApps}
            onRun={run}
            onEdit={(entry) => {
              setSheetOpen(false)
              setEditor({ mode: 'edit', command: entry.command, hostId: entry.hostId })
            }}
            onDelete={(entry) => void remove(entry)}
            onAdd={add}
          />
        </PopoverContent>
      </Popover>
      {hasOpenedEditor ? (
        <React.Suspense fallback={null}>
          <LazyTerminalQuickCommandDialog
            open={editor !== null}
            mode={editor?.mode ?? 'add'}
            command={
              editor?.command ??
              createTerminalQuickCommandDraft({ type: 'repo', repoId: commands.repoId })
            }
            hostId={editor?.hostId}
            repos={
              editor?.hostId.startsWith('runtime:')
                ? repos.filter((repo) => getRepoExecutionHostId(repo) === editor.hostId)
                : repos
            }
            agentPromptMaxLength={promptMaxLength}
            onOpenChange={(open) => !open && setEditor(null)}
            onSave={async (next) =>
              editor
                ? await useAppStore.getState().upsertTerminalQuickCommand(editor.hostId, next)
                : false
            }
          />
        </React.Suspense>
      ) : null}
    </div>
  )
}
