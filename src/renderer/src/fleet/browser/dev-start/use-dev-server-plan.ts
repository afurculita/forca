import { useEffect, useMemo, useState } from 'react'
import { workspacePortScanKeyForTarget } from '@/lib/workspace-ports/workspace-port-scan-requests'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { FleetDevServerGuess } from '../../../../../shared/fleet/dev-server'
import { splitWorktreeId } from '../../../../../shared/worktree/id'
import {
  useRememberedDevServerForWorktree,
  type RememberedDevServer
} from '../dev-badge/dev-server-memory'

// Forca fork (LOCAL-261): what "Start dev server" runs for a workspace. What last ran there
// (LOCAL-256's memory) wins; otherwise a guess from its project files (package.json and friends).

const LOCAL_SCAN_KEY = workspacePortScanKeyForTarget({ kind: 'local' })
// Project files change rarely; read them again after a while, not on every menu open.
const GUESS_TTL_MS = 30_000
const guesses = new Map<string, { at: number; value: Promise<FleetDevServerGuess | null> }>()

function readGuess(folder: string): Promise<FleetDevServerGuess | null> {
  const now = Date.now()
  const cached = guesses.get(folder)
  if (cached && now - cached.at < GUESS_TTL_MS) {
    return cached.value
  }
  // Tests that render the workspace menu run without a preload bridge.
  const api = typeof window.api === 'object' ? window.api.fleet?.devServer : undefined
  const value = api ? api.guess(folder).catch(() => null) : Promise.resolve(null)
  guesses.set(folder, { at: now, value })
  return value
}

export type DevServerPlan = {
  /** What to run, as the dev badge remembers servers: command, folder and workspace. */
  entry: RememberedDevServer
  /** The port it will likely listen on; null when not known. */
  port: number | null
  /** Where the command came from: `last run` or a project file such as `package.json`. */
  source: string
}

/** True when a server started from this workspace listens on this Mac now. */
export function useWorkspaceServerRunning(worktreeId: string): boolean {
  return useAppStoreKey(
    'workspacePortScansByKey',
    (scans) =>
      scans[LOCAL_SCAN_KEY]?.ports.some(
        (port) =>
          port.kind === 'workspace' &&
          port.owner.worktreeId === worktreeId &&
          port.processName !== 'Electron'
      ) ?? false
  )
}

/** Only workspaces on this Mac: an SSH workspace's server runs elsewhere. */
function useIsLocalWorkspace(worktreeId: string): boolean {
  const repoId = splitWorktreeId(worktreeId)?.repoId ?? null
  return useAppStoreKey('repos', (repos) => {
    const repo = repos.find((entry) => entry.id === repoId)
    return Boolean(repo) && !repo?.connectionId
  })
}

/** The command to start this workspace's dev server, or null when none is known. */
export function useDevServerPlan(worktree: {
  id: string
  path: string
  name: string
}): DevServerPlan | null {
  const local = useIsLocalWorkspace(worktree.id)
  const remembered = useRememberedDevServerForWorktree(local ? worktree.id : null)
  const [guess, setGuess] = useState<{ folder: string; value: FleetDevServerGuess | null } | null>(
    null
  )
  const needsGuess = local && !remembered
  useEffect(() => {
    if (!needsGuess) {
      return
    }
    let cancelled = false
    void readGuess(worktree.path).then((value) => {
      if (!cancelled) {
        setGuess({ folder: worktree.path, value })
      }
    })
    return () => {
      cancelled = true
    }
  }, [needsGuess, worktree.path])
  const guessed = guess && guess.folder === worktree.path ? guess.value : null

  return useMemo(() => {
    if (!local) {
      return null
    }
    if (remembered) {
      return { entry: remembered, port: remembered.port, source: 'remembered' }
    }
    if (!guessed) {
      return null
    }
    return {
      entry: {
        port: guessed.port ?? 0,
        worktreeId: worktree.id,
        worktreeName: worktree.name,
        kind: guessed.kind ?? 'server',
        command: guessed.command,
        cwd: worktree.path,
        ptyId: null
      },
      port: guessed.port,
      source: guessed.file
    }
  }, [local, remembered, guessed, worktree.id, worktree.name, worktree.path])
}
