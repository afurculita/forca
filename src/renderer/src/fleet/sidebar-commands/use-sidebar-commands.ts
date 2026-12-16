// Forca fork: the quick commands for the workspace on screen, split into this project's and the
// ones for everywhere. Same rules as upstream's tab-bar button (TabBarQuickCommandsButton).
import { useMemo } from 'react'
import { useAppStoreEntry, useAppStoreKey } from '@/store/use-app-store-keys'
import { useProjectHostSetupProjection } from '@/store/projects/use-project-host-setup-projection'
import {
  flattenTerminalQuickCommandHosts,
  type HostedTerminalQuickCommand,
  type TerminalQuickCommandHost,
  useTerminalQuickCommandHosts
} from '@/lib/terminal/quick-commands/use-terminal-quick-command-hosts'
import {
  getTerminalQuickCommandScope,
  isTerminalQuickCommandComplete
} from '../../../../shared/terminal/quick-commands/terminal-quick-commands'
import { terminalQuickCommandMatchesWorkspaceProject } from '../../../../shared/terminal/quick-commands/terminal-quick-command-project-scope'
import { getRepoIdFromWorktreeId } from '../../../../shared/worktree/id'
import { FLOATING_TERMINAL_WORKTREE_ID } from '../../../../shared/workspace/identity/floating-workspace-id'

export type SidebarCommands = {
  worktreeId: string
  groupId: string | null
  /** Null in folder workspaces and floating terminals: commands need a project to run in. */
  repoId: string | null
  repoCommands: HostedTerminalQuickCommand[]
  globalCommands: HostedTerminalQuickCommand[]
  mostRecent: HostedTerminalQuickCommand | null
  hosts: readonly TerminalQuickCommandHost[]
  refreshRemoteHost: () => void
  hostLoadFailed: boolean
  hostPending: boolean
}

export function useSidebarCommands(worktreeId: string): SidebarCommands {
  const groupId = useAppStoreEntry('activeGroupIdByWorktree', worktreeId, (id) => id ?? null)
  const recentId = useAppStoreEntry(
    'recentQuickCommandIdByGroup',
    groupId ?? '',
    (id) => id ?? null
  )
  const repos = useAppStoreKey('repos')
  const setups = useProjectHostSetupProjection().setups
  const { executionHostId, hosts, refreshRemoteHost, remoteHostLoadFailed, remoteHostPending } =
    useTerminalQuickCommandHosts(worktreeId)
  const repoId = useMemo(() => {
    if (!worktreeId || worktreeId === FLOATING_TERMINAL_WORKTREE_ID) {
      return null
    }
    const candidate = getRepoIdFromWorktreeId(worktreeId)
    return repos.some((repo) => repo.id === candidate) ? candidate : null
  }, [worktreeId, repos])

  const { repoCommands, globalCommands } = useMemo(() => {
    const repoList: HostedTerminalQuickCommand[] = []
    const globalList: HostedTerminalQuickCommand[] = []
    for (const entry of flattenTerminalQuickCommandHosts(hosts)) {
      if (!isTerminalQuickCommandComplete(entry.command)) {
        continue
      }
      const scope = getTerminalQuickCommandScope(entry.command)
      if (scope.type === 'global') {
        globalList.push(entry)
      } else if (
        scope.type === 'repo' &&
        terminalQuickCommandMatchesWorkspaceProject(entry.command, {
          commandHostId: entry.hostId,
          projectHostSetups: setups,
          targetHostId: executionHostId,
          targetRepoId: repoId
        })
      ) {
        repoList.push(entry)
      }
    }
    return { repoCommands: repoList, globalCommands: globalList }
  }, [executionHostId, hosts, setups, repoId])

  const mostRecent = useMemo(() => {
    const all = [...repoCommands, ...globalCommands]
    return (
      (recentId &&
        (all.find((entry) => entry.key === recentId) ??
          all.find((entry) => entry.command.id === recentId))) ||
      all[0] ||
      null
    )
  }, [repoCommands, globalCommands, recentId])

  return {
    worktreeId,
    groupId,
    repoId,
    repoCommands,
    globalCommands,
    mostRecent,
    hosts,
    refreshRemoteHost,
    hostLoadFailed: remoteHostLoadFailed,
    hostPending: remoteHostPending
  }
}
