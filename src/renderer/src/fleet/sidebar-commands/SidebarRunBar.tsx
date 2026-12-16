// Forca fork: the sidebar's run bar — a big button that runs the last quick command and a chevron
// that slides up the sheet of all of them (fleet/plans/sidebar-commands.md).
import React from 'react'
import { ChevronUp, Plus } from 'lucide-react'
import { ShortcutKeyCombo } from '@/components/ui/ShortcutKeyCombo'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { HostedTerminalQuickCommand } from '@/lib/terminal/quick-commands/use-terminal-quick-command-hosts'
import type { CommandRunState } from './command-runs-model'
import { CommandGlyph } from './SidebarCommandSheet'

type RunBarProps = {
  /** Null when there are no commands yet: the bar offers to add one. */
  mostRecent: HostedTerminalQuickCommand | null
  lastState: CommandRunState | undefined
  shortcut: { keys: string[]; doubleTap?: boolean } | undefined
  sheetOpen: boolean
  onRun: (entry: HostedTerminalQuickCommand) => void
  onAdd: () => void
  onToggleSheet: () => void
}

export const SidebarRunBar = React.forwardRef<HTMLDivElement, RunBarProps>(
  function SidebarRunBar(props, ref) {
    const t = useTranslate()
    const { mostRecent, shortcut, sheetOpen } = props
    const runLabel = mostRecent
      ? t('fleet.sidebarCommands.runLast', 'Run {{label}}', { label: mostRecent.command.label })
      : ''
    return (
      <div ref={ref} className="flex items-center gap-1.5 border-t border-border/60 px-2.5 py-2">
        {mostRecent ? (
          <button
            type="button"
            onClick={() => props.onRun(mostRecent)}
            title={runLabel}
            aria-label={runLabel}
            className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-[9px] border border-foreground/10 bg-gradient-to-b from-foreground/[0.09] to-foreground/[0.05] px-2.5 text-[12.5px] font-semibold text-foreground shadow-sm hover:from-foreground/[0.13] hover:to-foreground/[0.08] active:scale-[0.99]"
          >
            <CommandGlyph entry={mostRecent} state={props.lastState} />
            <span className="min-w-0 flex-1 truncate text-left">{mostRecent.command.label}</span>
            {shortcut ? (
              <ShortcutKeyCombo
                keys={shortcut.keys}
                doubleTap={shortcut.doubleTap}
                className="shrink-0 gap-0.5 opacity-60"
                keyCapClassName="min-w-0 px-1 py-0 text-[10px] shadow-none"
              />
            ) : null}
          </button>
        ) : (
          <button
            type="button"
            onClick={props.onAdd}
            className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-[9px] border border-dashed border-foreground/15 px-2.5 text-[12px] text-muted-foreground hover:border-foreground/25 hover:text-foreground"
          >
            <Plus className="size-3.5" />
            {t('fleet.sidebarCommands.addFirst', 'Add a quick command')}
          </button>
        )}
        {mostRecent ? (
          <button
            type="button"
            onClick={props.onToggleSheet}
            aria-expanded={sheetOpen}
            aria-label={t('fleet.sidebarCommands.all', 'All quick commands')}
            title={t('fleet.sidebarCommands.all', 'All quick commands')}
            className={cn(
              'grid size-8 shrink-0 place-items-center rounded-[9px] border border-foreground/10 bg-foreground/[0.06] text-foreground hover:bg-foreground/[0.11]',
              sheetOpen && 'bg-foreground/[0.12]'
            )}
          >
            <ChevronUp className={cn('size-3.5 transition-transform', sheetOpen && 'rotate-180')} />
          </button>
        ) : null}
      </div>
    )
  }
)
