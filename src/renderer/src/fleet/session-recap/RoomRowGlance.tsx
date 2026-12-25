// Forca fork: what a chat's room holds, at a glance, on its sidebar row in place of the agent's
// last words: a small icon per kind of tab (pages, terminals, files, diffs) with a count, and a
// tiny chart of the room's RAM (the shaded shape) and CPU (the line) over the last two minutes.
// Kept faint so the chat's name stays the thing you read; it brightens when you point at the row.
import type React from 'react'
import { FileText, GitCompare, Globe, SquareTerminal, type LucideIcon } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import type { DashboardAgentRow } from '@/lib/agent-status/presentation/dashboard-agent-row'
import { useWorktreeRuntimeTarget } from '@/runtime/rpc/targets/use-worktree-runtime-target'
import {
  formatCpu,
  formatMemoryCompact
} from '@/components/status-bar/resources/popover/resource-usage-metrics'
import type { RoomTabSection } from '../chat-rooms/chat-room-model'
import { RoomSoundMark } from '../chat-rooms/RoomPageSound'
import type { RoomUsage } from './room-usage'
import { useRoomUsageSeries } from './room-usage-poll'
import { roomChartPaths } from './room-usage-series'
import { useRoomTabs } from './use-room-tabs'

const KINDS: readonly { section: RoomTabSection; Icon: LucideIcon }[] = [
  { section: 'pages', Icon: Globe },
  { section: 'terminals', Icon: SquareTerminal },
  { section: 'files', Icon: FileText },
  { section: 'changes', Icon: GitCompare }
]

const CHART_WIDTH = 22
const CHART_HEIGHT = 10

function RoomChart({ samples }: { samples: readonly RoomUsage[] }): React.JSX.Element | null {
  const t = useTranslate()
  const last = samples.at(-1)
  const paths = roomChartPaths(samples, CHART_WIDTH, CHART_HEIGHT)
  if (!last || last.counted === 0 || !paths) {
    return null
  }
  const label = t('fleet.roomGlance.usage', 'Room: {{memory}} RAM · {{cpu}} CPU', {
    memory: formatMemoryCompact(last.memory),
    cpu: formatCpu(last.cpu)
  })
  return (
    <svg
      data-forca-room-chart
      role="img"
      aria-label={label}
      width={CHART_WIDTH}
      height={CHART_HEIGHT}
      viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
      className="shrink-0 overflow-visible"
    >
      <title>{label}</title>
      <path d={paths.memoryArea} className="fill-current opacity-20" />
      <path
        d={paths.cpuLine}
        className="fill-none stroke-current"
        strokeWidth={1}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function RoomRowGlance({ agent }: { agent: DashboardAgentRow }): React.JSX.Element | null {
  const t = useTranslate()
  const tabs = useRoomTabs(agent)
  // Only this computer's processes can be read; a chat on another computer shows no chart.
  const local = useWorktreeRuntimeTarget(agent.tab.worktreeId)?.kind === 'local'
  const samples = useRoomUsageSeries(
    agent.paneKey,
    agent.tab.worktreeId,
    tabs.tabIds,
    tabs.agentSessionIds,
    local
  )
  const names: Record<RoomTabSection, (count: number) => string> = {
    pages: (count) =>
      t('fleet.roomStats.pages', '{{count}} pages', { count, defaultValue_one: '{{count}} page' }),
    terminals: (count) =>
      t('fleet.roomStats.terminals', '{{count}} terminals', {
        count,
        defaultValue_one: '{{count}} terminal'
      }),
    files: (count) =>
      t('fleet.roomStats.files', '{{count}} files', { count, defaultValue_one: '{{count}} file' }),
    changes: (count) =>
      t('fleet.roomStats.changes', '{{count}} diffs', { count, defaultValue_one: '{{count}} diff' })
  }
  const kinds = KINDS.filter(({ section }) => tabs.counts[section] > 0)
  if (kinds.length === 0 && !samples.at(-1)?.counted) {
    return null
  }
  return (
    <span
      data-forca-room-glance
      className="inline-flex shrink-0 items-center gap-1.5 text-3xs tabular-nums text-muted-foreground/60 transition-colors group-hover/compact-agent-row:text-muted-foreground"
    >
      <RoomSoundMark browserTabIds={tabs.pageIds} />
      {kinds.map(({ section, Icon }) => {
        const count = tabs.counts[section]
        return (
          <span
            key={section}
            className="inline-flex items-center gap-px"
            title={names[section](count)}
          >
            <Icon className="size-2.5" aria-hidden />
            {count > 1 ? <span aria-hidden>{count}</span> : null}
            <span className="sr-only">{names[section](count)}</span>
          </span>
        )
      })}
      <RoomChart samples={samples} />
    </span>
  )
}
