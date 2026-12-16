// Forca fork: the numbers at the foot of a chat's hover card: how much RAM and CPU its room uses,
// what tabs the room holds, and when the chat started. Mounted only while the card is open, so it
// reads process usage only then.
import { useEffect, useMemo, useState } from 'react'
import type React from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import {
  formatCpu,
  formatMemoryCompact
} from '@/components/status-bar/resources/popover/resource-usage-metrics'
import { chatPaneKeySessionId } from '../../../../shared/agent-session/view/chat-pane-address'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import { useChatTabForPane } from '../chat-rooms/ChatRoomTree'
import { roomTabSection, type RoomTabSection } from '../chat-rooms/chat-room-model'
import { chatKeyForTab } from '../chat-rooms/tab-owner-resolve'
import { useChatOpenTabIds } from '../chat-rooms/tab-owner-store'
import { useSessionRecapAge } from './SessionRecapParts'
import { sumRoomUsage, type RoomUsage } from './room-usage'

const POLL_MS = 2000

type RoomTabCounts = Record<RoomTabSection, number>

/** The room's tabs by kind, and the ids its processes go by. */
function useRoomTabs(agent: DashboardAgentRow): {
  counts: RoomTabCounts
  tabIds: ReadonlySet<string>
  agentSessionIds: ReadonlySet<string>
} {
  const worktreeId = agent.tab.worktreeId
  const chatTab = useChatTabForPane(worktreeId, agent.paneKey)
  const chat = chatTab ? chatKeyForTab(chatTab) : null
  const ownedIds = useChatOpenTabIds(worktreeId, chat)
  const tabs = useAppStoreKey('unifiedTabsByWorktree', (all) => all[worktreeId])
  return useMemo(() => {
    const counts: RoomTabCounts = { pages: 0, terminals: 0, changes: 0, files: 0 }
    // The chat's own terminal (a CLI chat) counts too; its pane key names the terminal.
    const tabIds = new Set<string>([agent.tab.id])
    const sessionId = chatPaneKeySessionId(agent.paneKey)
    const agentSessionIds = new Set<string>(sessionId ? [sessionId] : [])
    if (chatTab) {
      tabIds.add(chatTab.id).add(chatTab.entityId)
      if (chatTab.contentType === 'agent-session') {
        agentSessionIds.add(chatTab.entityId)
      }
    }
    for (const id of ownedIds) {
      const tab = tabs?.find((entry) => entry.id === id)
      if (!tab) {
        continue
      }
      const section = roomTabSection(tab.contentType)
      if (section) {
        counts[section] += 1
      }
      if (tab.contentType === 'terminal') {
        tabIds.add(tab.id).add(tab.entityId)
      } else if (tab.contentType === 'agent-session') {
        agentSessionIds.add(tab.entityId)
      }
    }
    return { counts, tabIds, agentSessionIds }
  }, [agent.tab.id, agent.paneKey, chatTab, ownedIds, tabs])
}

/** The room's usage, read every two seconds while mounted; null until the first read, or when the
 *  chat runs on another computer (this computer's processes say nothing about it). */
function useRoomUsage(
  worktreeId: string,
  local: boolean,
  tabIds: ReadonlySet<string>,
  agentSessionIds: ReadonlySet<string>
): RoomUsage | null {
  const [usage, setUsage] = useState<RoomUsage | null>(null)
  useEffect(() => {
    if (!local) {
      return
    }
    let live = true
    const read = (): void => {
      window.api.memory
        .getSnapshot()
        .then((snapshot) => {
          if (live && snapshot) {
            setUsage(sumRoomUsage(snapshot, worktreeId, tabIds, agentSessionIds))
          }
        })
        .catch(() => undefined)
    }
    read()
    const timer = setInterval(read, POLL_MS)
    return () => {
      live = false
      clearInterval(timer)
    }
  }, [local, worktreeId, tabIds, agentSessionIds])
  return local ? usage : null
}

function Stat({ label, value }: { label: string; value: string }): React.JSX.Element {
  return (
    <div className="flex min-w-0 flex-col rounded-md bg-muted/50 px-2 py-1">
      <span className="text-[10px] text-muted-foreground">{label}</span>
      <span className="truncate font-medium tabular-nums">{value}</span>
    </div>
  )
}

export function RoomStats({
  agent,
  target
}: {
  agent: DashboardAgentRow
  target: RuntimeClientTarget
}): React.JSX.Element {
  const t = useTranslate()
  const age = useSessionRecapAge()
  const { counts, tabIds, agentSessionIds } = useRoomTabs(agent)
  const local = target.kind === 'local'
  const usage = useRoomUsage(agent.tab.worktreeId, local, tabIds, agentSessionIds)
  const tabTotal = counts.pages + counts.terminals + counts.changes + counts.files
  const pending = '…'
  const memory = !local
    ? t('fleet.roomStats.remote', 'Not here')
    : usage
      ? formatMemoryCompact(usage.memory)
      : pending
  const cpu = !local ? '—' : usage ? formatCpu(usage.cpu) : pending
  const parts = [
    counts.pages > 0
      ? t('fleet.roomStats.pages', '{{count}} pages', {
          count: counts.pages,
          defaultValue_one: '{{count}} page'
        })
      : null,
    counts.terminals > 0
      ? t('fleet.roomStats.terminals', '{{count}} terminals', {
          count: counts.terminals,
          defaultValue_one: '{{count}} terminal'
        })
      : null,
    counts.changes > 0
      ? t('fleet.roomStats.changes', '{{count}} diffs', {
          count: counts.changes,
          defaultValue_one: '{{count}} diff'
        })
      : null,
    counts.files > 0
      ? t('fleet.roomStats.files', '{{count}} files', {
          count: counts.files,
          defaultValue_one: '{{count}} file'
        })
      : null
  ].filter((part): part is string => part !== null)
  return (
    <div data-forca-room-stats className="flex flex-col gap-1">
      <div className="grid grid-cols-3 gap-1">
        <Stat label={t('fleet.roomStats.memory', 'Room RAM')} value={memory} />
        <Stat label={t('fleet.roomStats.cpu', 'CPU')} value={cpu} />
        <Stat label={t('fleet.roomStats.tabs', 'Tabs')} value={String(tabTotal)} />
      </div>
      <div className="text-[11px] text-muted-foreground">
        {[
          ...parts,
          t('fleet.roomStats.started', 'started {{age}}', { age: age(agent.startedAt) })
        ].join(' · ')}
        {counts.pages > 0 && local ? (
          <span className="block text-muted-foreground/70">
            {t(
              'fleet.roomStats.pagesNote',
              'Pages share the browser’s memory, so RAM leaves them out.'
            )}
          </span>
        ) : null}
      </div>
    </div>
  )
}
