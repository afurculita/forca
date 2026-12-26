// Forca fork: works out who needs you, for the menu bar menu (src/main/fleet/tray/).
import type { AppState } from '@/store/types'
import type { DashboardAgentRow } from '@/lib/agent-status/presentation/dashboard-agent-row'
import {
  dashboardRowBucketProjection,
  readAgentRowTurnRecords
} from '@/store/slices/agent-status/projection/dashboard-row-bucket'
import { findWorktreeById } from '@/store/github/refresh/worktree-refresh'
import { resolveWorktreeDisplayName } from '@/lib/workspace/display/worktree-default-display-name'
import { getAgentRowPrimaryText } from '../../../../shared/agent-status/presentation/agent-row-primary-text'
import { formatAgentTypeLabel } from '../../../../shared/agent-status/presentation/agent-type-label'
import {
  TRAY_CHAT_LIMIT,
  type TrayChat,
  type TrayDigest
} from '../../../../shared/fleet/tray/tray-digest'
import { isWaitingForYou } from '../spaces/spaces-model'
import { spaceCatalog } from '../spaces/space-data'

/** The store fields the digest reads. */
export const TRAY_DIGEST_KEYS = [
  'repos',
  'projectGroups',
  'worktreesByRepo',
  'folderWorkspaces',
  'activeWorktreeId',
  'activeWorkspaceExecutionHostId',
  'agentStatusByPaneKey',
  'acknowledgedAgentsByPaneKey'
] as const
export type TrayDigestState = Pick<AppState, (typeof TRAY_DIGEST_KEYS)[number]>

type Found = { row: DashboardAgentRow; place: string; state: TrayChat['state'] }

function placeName(state: TrayDigestState, id: string, fallback: string): string {
  const worktree = findWorktreeById(state, id)
  return worktree ? resolveWorktreeDisplayName(worktree) : fallback
}

function chatTitle(row: DashboardAgentRow): string {
  return getAgentRowPrimaryText(row.entry) || formatAgentTypeLabel(row.agentType)
}

export function buildTrayDigest(state: TrayDigestState): TrayDigest {
  const projection = state.agentStatusByPaneKey.projection
  const turns = readAgentRowTurnRecords(state)
  const found: Found[] = []
  let working = 0
  for (const workspaces of spaceCatalog(state).bySpace.values()) {
    for (const workspace of workspaces) {
      for (const row of projection.list(workspace.id)) {
        // Chats only: subagents belong to their chat.
        if (row.rowSource === 'subagent' || (row.lineage?.depth ?? 0) !== 0) {
          continue
        }
        if (row.state === 'working') {
          working += 1
          continue
        }
        const waiting = isWaitingForYou(row.state)
        if (
          !waiting &&
          !(row.state === 'done' && dashboardRowBucketProjection(row, turns).unseen)
        ) {
          continue
        }
        found.push({
          row,
          place: placeName(state, workspace.id, workspace.displayName),
          state: waiting ? 'waiting' : 'done'
        })
      }
    }
  }
  // Waiting chats first, newest first within each kind.
  found.sort(
    (a, b) =>
      Number(b.state === 'waiting') - Number(a.state === 'waiting') ||
      b.row.entry.updatedAt - a.row.entry.updatedAt
  )
  return {
    chats: found.slice(0, TRAY_CHAT_LIMIT).map(({ row, place, state: chatState }) => ({
      key: row.paneKey,
      title: chatTitle(row),
      place,
      state: chatState
    })),
    more: Math.max(0, found.length - TRAY_CHAT_LIMIT),
    working
  }
}

/** The chat row a tray click names, if it is still there. */
export function findTrayChat(state: TrayDigestState, key: string): DashboardAgentRow | null {
  const projection = state.agentStatusByPaneKey.projection
  const worktreeId = projection.rowWorktree(key)
  if (!worktreeId) {
    return null
  }
  return projection.list(worktreeId).find((row) => row.paneKey === key) ?? null
}
