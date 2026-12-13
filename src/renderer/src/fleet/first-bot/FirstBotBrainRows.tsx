// Forca fork: the "What powers it" rows on the first-bot screen. Each row reads its own install
// state and reports what Create needs back to the screen.
import { useEffect, type JSX } from 'react'
import { Check, Download, Gift, LoaderCircle } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { AgentIcon } from '@/components/agent/icons/AgentIcon'
import { getAgentLabel } from '@/lib/agent-catalog/agent-catalog'
import {
  useManagedRuntimeInstall,
  type ManagedRuntimeInstallObservation
} from '@/runtime/hosts/installation/use-managed-runtime-install'
import { installManagedRuntime } from '@/runtime/hosts/installation/managed-runtime-install-status'
import { formatBytes } from '../../../../shared/text/format-bytes'
import type { ManagedRuntimeInstallState } from '../../../../shared/agent-launch/installation/managed-runtime-install'
import type { FirstBotAgentRow } from './first-bot-brains'
import { useFreeOpenCodeModel } from './use-free-opencode-model'

/** What a row tells the screen. */
export type FirstBotBrainStatus = {
  visible: boolean
  /** Create may go: the agent is ready, or Forca is downloading it and the bot's page waits for it. */
  creatable: boolean
  /** Pinned for the free row: the bot's chats start on it. */
  model?: string
  /** Why Create waits, when it does. */
  blockedReason?: string
}

const LOCAL = { kind: 'local' } as const
const WORKING_PHASES = new Set(['downloading', 'extracting', 'verifying'])

type Install = {
  /** Forca can download this agent here. */
  offered: boolean
  installed: boolean
  working: boolean
  failed: boolean
  progress: number | null
  sizeLabel: string | null
  start: () => void
}

function readInstall(observation: ManagedRuntimeInstallObservation): Install {
  const state: ManagedRuntimeInstallState | null =
    observation.kind === 'active' && observation.snapshot.kind === 'known'
      ? observation.snapshot.state
      : null
  const operation = state?.operation ?? null
  const working = operation !== null && WORKING_PHASES.has(operation.phase)
  const total = operation?.totalBytes ?? state?.downloadBytes ?? null
  return {
    offered: state?.available === true,
    installed: state?.source != null,
    working,
    failed: operation?.phase === 'failed',
    progress:
      working && operation && operation.totalBytes
        ? Math.min(100, Math.round((operation.downloadedBytes / operation.totalBytes) * 100))
        : null,
    sizeLabel: total ? formatBytes(total) : null,
    start: () => {
      if (observation.kind === 'active' && !working) {
        void installManagedRuntime(observation.subject).catch(() => {})
      }
    }
  }
}

function RowShell({
  selected,
  onSelect,
  icon,
  title,
  note,
  noteTone = 'muted',
  badge
}: {
  selected: boolean
  onSelect: () => void
  icon: JSX.Element
  title: string
  note: string
  noteTone?: 'muted' | 'error'
  badge?: JSX.Element | null
}): JSX.Element {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        'flex w-full items-center gap-3 rounded-lg border px-3.5 py-3 text-left transition-colors',
        selected
          ? 'border-foreground/40 bg-accent/60 ring-1 ring-foreground/20'
          : 'border-border hover:bg-accent/40'
      )}
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-foreground">{title}</span>
        <span
          className={cn(
            'block truncate text-xs',
            noteTone === 'error' ? 'text-destructive' : 'text-muted-foreground'
          )}
        >
          {note}
        </span>
      </span>
      {badge}
      <span
        aria-hidden
        className={cn(
          'flex size-4 shrink-0 items-center justify-center rounded-full border',
          selected ? 'border-foreground bg-foreground text-background' : 'border-border'
        )}
      >
        {selected ? <Check className="size-3" /> : null}
      </span>
    </button>
  )
}

function installNote(install: Install, label: string): { note: string; tone: 'muted' | 'error' } {
  if (install.failed) {
    return { note: `The download failed. Pick it again to retry.`, tone: 'error' }
  }
  if (install.working) {
    return {
      note:
        install.progress === null
          ? `Forca is getting ${label} ready…`
          : `Downloading ${label}… ${install.progress}%`,
      tone: 'muted'
    }
  }
  return {
    note: install.sizeLabel
      ? `Forca downloads it for you · ${install.sizeLabel}`
      : 'Forca downloads it for you',
    tone: 'muted'
  }
}

/** An agent the user has, or one Forca can download. Hidden when it is neither. */
export function FirstBotAgentBrainRow({
  row,
  selected,
  onSelect,
  onStatus
}: {
  row: FirstBotAgentRow
  selected: boolean
  onSelect: () => void
  onStatus: (status: FirstBotBrainStatus) => void
}): JSX.Element | null {
  const install = readInstall(useManagedRuntimeInstall(LOCAL, row.agent, !row.ready))
  const label = getAgentLabel(row.agent)
  const visible = row.ready || install.offered || install.installed
  const creatable = row.ready || install.installed || install.working
  const blockedReason = creatable ? undefined : `Pick ${label} to start its download.`
  useEffect(() => {
    onStatus({ visible, creatable, ...(blockedReason ? { blockedReason } : {}) })
  }, [visible, creatable, blockedReason, onStatus])
  if (!visible) {
    return null
  }
  const pick = (): void => {
    onSelect()
    if (!row.ready && !install.installed) {
      install.start()
    }
  }
  const { note, tone } = row.ready
    ? { note: 'Ready on this computer', tone: 'muted' as const }
    : installNote(install, label)
  return (
    <RowShell
      selected={selected}
      onSelect={pick}
      icon={<AgentIcon agent={row.agent} size={18} />}
      title={label}
      note={note}
      noteTone={tone}
      badge={
        install.working ? (
          <LoaderCircle className="size-4 shrink-0 animate-spin text-muted-foreground" />
        ) : !row.ready && !install.installed ? (
          <Download className="size-4 shrink-0 text-muted-foreground" />
        ) : null
      }
    />
  )
}

/** OpenCode on one of its free models: no AI plan, no account. Hidden when no free model is found. */
export function FirstBotFreeBrainRow({
  openCode,
  selected,
  onSelect,
  onStatus
}: {
  /** OpenCode's own row, when the agent menu lists it. */
  openCode: FirstBotAgentRow | undefined
  selected: boolean
  onSelect: () => void
  onStatus: (status: FirstBotBrainStatus) => void
}): JSX.Element | null {
  const install = readInstall(useManagedRuntimeInstall(LOCAL, 'opencode', true))
  const installed = openCode?.ready === true || install.installed
  const free = useFreeOpenCodeModel(installed)
  const visible = free.state !== 'none' && (installed || install.offered)
  const model = free.state === 'found' ? free.model : undefined
  const blockedReason = model
    ? undefined
    : installed
      ? 'Finding a free model…'
      : install.working
        ? 'OpenCode is still downloading.'
        : 'Pick the free option to start its download.'
  useEffect(() => {
    onStatus({
      visible,
      creatable: model !== undefined,
      ...(model ? { model } : {}),
      ...(blockedReason ? { blockedReason } : {})
    })
  }, [visible, model, blockedReason, onStatus])
  if (!visible) {
    return null
  }
  const pick = (): void => {
    onSelect()
    if (!installed) {
      install.start()
    }
  }
  const { note, tone } = !installed
    ? installNote(install, 'OpenCode')
    : free.state === 'found'
      ? {
          note: `Runs on ${free.model.replace(/^opencode\//, '')} through OpenCode`,
          tone: 'muted' as const
        }
      : { note: 'Finding a free model…', tone: 'muted' as const }
  return (
    <RowShell
      selected={selected}
      onSelect={pick}
      icon={<Gift className="size-[18px] text-foreground" />}
      title="Free models · no account needed"
      note={note}
      noteTone={tone}
      badge={
        install.working || free.state === 'reading' ? (
          <LoaderCircle className="size-4 shrink-0 animate-spin text-muted-foreground" />
        ) : null
      }
    />
  )
}
