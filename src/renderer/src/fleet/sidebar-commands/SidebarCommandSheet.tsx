// Forca fork: the sheet the run bar's chevron slides up — every quick command, a search box that
// filters as you type, and each command's last result (fleet/plans/sidebar-commands.md).
import React, { useMemo, useState } from 'react'
import { Check, Pencil, Pin, Play, Plus, Search, Trash2, X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { AgentIcon } from '@/components/agent/icons/AgentIcon'
import { HostCombobox } from '@/components/host-picker/HostCombobox'
import type {
  HostedTerminalQuickCommand,
  TerminalQuickCommandHost
} from '@/lib/terminal/quick-commands/use-terminal-quick-command-hosts'
import {
  getTerminalQuickCommandBody,
  isTerminalAgentQuickCommand
} from '../../../../shared/terminal/quick-commands/terminal-quick-commands'
import type { CommandRunState } from './command-runs-model'

type SheetProps = {
  repoCommands: readonly HostedTerminalQuickCommand[]
  globalCommands: readonly HostedTerminalQuickCommand[]
  hosts: readonly TerminalQuickCommandHost[]
  hostLoadFailed: boolean
  /** The latest run's state for each command key. */
  lastState: ReadonlyMap<string, CommandRunState>
  /** Keys of the commands this project marks as dev apps. */
  devAppKeys: readonly string[]
  /** Dev apps that are not running yet. */
  devAppsToStart: number
  onToggleDevApp: (entry: HostedTerminalQuickCommand) => void
  onStartDevApps: () => void
  onRun: (entry: HostedTerminalQuickCommand) => void
  onEdit: (entry: HostedTerminalQuickCommand) => void
  onDelete: (entry: HostedTerminalQuickCommand) => void
  onAdd: (hostId: TerminalQuickCommandHost['hostId']) => void
}

function matches(entry: HostedTerminalQuickCommand, query: string): boolean {
  if (!query) {
    return true
  }
  const text = `${entry.command.label} ${getTerminalQuickCommandBody(entry.command)}`.toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word))
}

export function SidebarCommandSheet(props: SheetProps): React.JSX.Element {
  const t = useTranslate()
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const repo = useMemo(
    () => props.repoCommands.filter((e) => matches(e, query.trim())),
    [props.repoCommands, query]
  )
  const global = useMemo(
    () => props.globalCommands.filter((e) => matches(e, query.trim())),
    [props.globalCommands, query]
  )
  const all = [...repo, ...global]
  const selected = all[Math.min(cursor, all.length - 1)] ?? null

  const onKeyDown = (event: React.KeyboardEvent): void => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      setCursor(
        (value) => (Math.min(value, all.length - 1) + step + all.length) % Math.max(all.length, 1)
      )
    } else if (event.key === 'Enter' && selected) {
      event.preventDefault()
      props.onRun(selected)
    } else if (event.key.toLowerCase() === 'e' && (event.metaKey || event.ctrlKey) && selected) {
      event.preventDefault()
      props.onEdit(selected)
    }
  }

  const row = (entry: HostedTerminalQuickCommand): React.JSX.Element => {
    const isSelected = entry === selected
    const isDevApp = props.devAppKeys.includes(entry.key)
    const devAppLabel = isDevApp
      ? t('fleet.sidebarCommands.unmarkDevApp', 'Remove from dev apps')
      : t('fleet.sidebarCommands.markDevApp', 'Mark as a dev app (starts with Start dev apps)')
    return (
      <li key={entry.key}>
        <div
          data-forca-sidebar-command={entry.command.label}
          onMouseMove={() => setCursor(all.indexOf(entry))}
          className={cn(
            'group/cmd flex h-8 items-center gap-2 rounded-md px-2 text-[12.5px]',
            isSelected && 'bg-foreground/[0.08]'
          )}
        >
          <button
            type="button"
            onClick={() => props.onRun(entry)}
            className="flex min-w-0 flex-1 items-center gap-2 text-left"
          >
            <CommandGlyph entry={entry} state={props.lastState.get(entry.key)} />
            <span className="shrink-0 truncate font-medium text-foreground">
              {entry.command.label}
            </span>
            <span className="min-w-0 flex-1 truncate font-mono text-[10.5px] text-muted-foreground">
              {getTerminalQuickCommandBody(entry.command)}
            </span>
          </button>
          {isTerminalAgentQuickCommand(entry.command) ? null : (
            <button
              type="button"
              aria-label={devAppLabel}
              aria-pressed={isDevApp}
              title={devAppLabel}
              onClick={() => props.onToggleDevApp(entry)}
              className={cn(
                'grid size-5 shrink-0 place-items-center rounded hover:bg-foreground/10',
                isDevApp
                  ? 'text-amber-300'
                  : cn('text-muted-foreground hover:text-foreground', !isSelected && 'invisible')
              )}
            >
              <Pin className="size-3" fill={isDevApp ? 'currentColor' : 'none'} />
            </button>
          )}
          <span className={cn('hidden shrink-0 items-center gap-0.5', isSelected && 'flex')}>
            <IconButton
              label={t('fleet.sidebarCommands.edit', 'Edit')}
              onClick={() => props.onEdit(entry)}
            >
              <Pencil className="size-3" />
            </IconButton>
            <IconButton
              label={t('fleet.sidebarCommands.delete', 'Delete')}
              onClick={() => props.onDelete(entry)}
            >
              <Trash2 className="size-3" />
            </IconButton>
          </span>
        </div>
      </li>
    )
  }

  return (
    <div
      data-forca-sidebar-command-sheet=""
      className="flex max-h-[min(420px,70vh)] flex-col"
      onKeyDown={onKeyDown}
    >
      <label className="flex h-8 shrink-0 items-center gap-2 rounded-lg border border-border bg-background/60 px-2 text-muted-foreground focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25">
        <Search className="size-3.5 shrink-0" />
        <input
          autoFocus
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setCursor(0)
          }}
          placeholder={t('fleet.sidebarCommands.search', 'Run a command…')}
          aria-label={t('fleet.sidebarCommands.search', 'Run a command…')}
          className="min-w-0 flex-1 bg-transparent text-[12.5px] text-foreground outline-none placeholder:text-muted-foreground"
        />
      </label>
      {props.devAppKeys.length > 0 && !query ? (
        <button
          type="button"
          data-forca-start-dev-apps=""
          disabled={props.devAppsToStart === 0}
          onClick={props.onStartDevApps}
          className="mt-1.5 flex h-8 shrink-0 items-center gap-2 rounded-md border border-amber-400/25 bg-amber-400/[0.08] px-2 text-left text-[12.5px] font-medium text-foreground hover:bg-amber-400/[0.14] disabled:cursor-default disabled:border-border/60 disabled:bg-transparent disabled:font-normal disabled:text-muted-foreground"
        >
          <Play className="size-3 shrink-0" fill="currentColor" strokeWidth={0} />
          <span className="min-w-0 flex-1 truncate">
            {props.devAppsToStart === 0
              ? t('fleet.sidebarCommands.devAppsRunning', 'All dev apps are running')
              : t('fleet.sidebarCommands.startDevAppsCount', 'Start dev apps ({{count}})', {
                  count: props.devAppsToStart
                })}
          </span>
        </button>
      ) : null}
      <div className="scrollbar-sleek -mx-1 mt-1 min-h-0 flex-1 overflow-y-auto px-1">
        {repo.length > 0 ? (
          <Group title={t('fleet.sidebarCommands.thisProject', 'This project')}>
            {repo.map(row)}
          </Group>
        ) : null}
        {global.length > 0 ? (
          <Group title={t('fleet.sidebarCommands.everywhere', 'Everywhere')}>
            {global.map(row)}
          </Group>
        ) : null}
        {all.length === 0 ? (
          <p className="px-2 py-4 text-center text-[12px] text-muted-foreground">
            {query
              ? t('fleet.sidebarCommands.noMatch', 'No command matches.')
              : props.hostLoadFailed
                ? t(
                    'fleet.sidebarCommands.loadFailed',
                    'Could not load commands from the remote host.'
                  )
                : t('fleet.sidebarCommands.none', 'No quick commands yet.')}
          </p>
        ) : null}
      </div>
      <div className="mt-1 flex shrink-0 items-center gap-3 border-t border-border/60 px-1 pt-1.5 text-[10.5px] text-muted-foreground">
        <span>{t('fleet.sidebarCommands.hintRun', '↵ run')}</span>
        <span>{t('fleet.sidebarCommands.hintEdit', '⌘E edit')}</span>
        <span className="ml-auto flex items-center gap-1">
          {props.hosts.length === 1 ? (
            <button
              type="button"
              onClick={() => props.onAdd(props.hosts[0].hostId)}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-foreground/10 hover:text-foreground"
            >
              <Plus className="size-3" />
              {t('fleet.sidebarCommands.new', 'New')}
            </button>
          ) : props.hosts.length > 1 ? (
            // More than one host: pick where the new command goes from the bounded host picker.
            <HostCombobox
              inline
              value=""
              notifyOnReselect
              placeholder={t('fleet.sidebarCommands.newOnHost', 'New on…')}
              ariaLabel={t('fleet.sidebarCommands.newOnHost', 'New on…')}
              options={props.hosts.map((host) => ({ id: host.hostId, label: host.label }))}
              onChange={(id) => {
                const host = props.hosts.find((entry) => entry.hostId === id)
                if (host) {
                  props.onAdd(host.hostId)
                }
              }}
              className="h-5 gap-1 border-0 bg-transparent px-1.5 text-[10.5px] text-muted-foreground shadow-none hover:bg-foreground/10 hover:text-foreground"
            />
          ) : null}
        </span>
      </div>
    </div>
  )
}

function Group(props: { title: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <section className="pt-1.5">
      <h4 className="px-2 pb-0.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
        {props.title}
      </h4>
      <ul>{props.children}</ul>
    </section>
  )
}

function IconButton(props: {
  label: string
  onClick: () => void
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <button
      type="button"
      aria-label={props.label}
      title={props.label}
      onClick={props.onClick}
      className="grid size-5 place-items-center rounded text-muted-foreground hover:bg-foreground/10 hover:text-foreground"
    >
      {props.children}
    </button>
  )
}

/** ▶ ready, a spinner while running, ✓ or ✗ for the last result; an agent's own icon for prompts. */
export function CommandGlyph(props: {
  entry: HostedTerminalQuickCommand
  state: CommandRunState | undefined
}): React.JSX.Element {
  const { command } = props.entry
  if (isTerminalAgentQuickCommand(command)) {
    return <AgentIcon agent={command.agent} size={12} />
  }
  switch (props.state) {
    case 'running':
      return (
        <span
          aria-hidden
          className="size-3 shrink-0 animate-spin rounded-full border-2 border-amber-400/25 border-t-amber-400"
        />
      )
    case 'passed':
      return <Check className="size-3 shrink-0 text-emerald-400" strokeWidth={3} />
    case 'failed':
      return <X className="size-3 shrink-0 text-red-400" strokeWidth={3} />
    default:
      return (
        <Play className="size-3 shrink-0 text-foreground/80" fill="currentColor" strokeWidth={0} />
      )
  }
}
