import {
  CircleCheck,
  FileDiff,
  FileText,
  GitGraph,
  GitMerge,
  GitPullRequest,
  Globe,
  MessageSquare,
  Smartphone,
  SquareTerminal,
  X,
  type LucideIcon
} from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { TabContentType } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import type { ChatChip } from './chat-chips-model'

export const KIND_ICONS: Record<TabContentType, LucideIcon> = {
  terminal: SquareTerminal,
  editor: FileText,
  diff: FileDiff,
  'conflict-review': GitMerge,
  'check-details': CircleCheck,
  'git-graph': GitGraph,
  'pull-request': GitPullRequest,
  'agent-session': MessageSquare,
  browser: Globe,
  simulator: Smartphone,
  room: MessageSquare
}

const FOCUS_RING = 'outline-none focus-visible:ring-2 focus-visible:ring-ring'

/** One tab a chat opened. Solid while open, dashed once closed. */
export function ChatTabChip({
  chip,
  onOpen,
  onClose
}: {
  chip: ChatChip
  onOpen: (chip: ChatChip) => void
  onClose: (chip: ChatChip) => void
}): React.JSX.Element {
  const t = useTranslate()
  const Icon = KIND_ICONS[chip.kind]
  const disabled = !chip.open && !chip.reopenable
  const hint = chip.open
    ? t('fleet.chatRooms.chips.showBeside', 'Show beside the chat')
    : chip.reopenable
      ? t('fleet.chatRooms.chips.reopen', 'Closed. Click to open it again')
      : chip.kind === 'terminal'
        ? t('fleet.chatRooms.chips.terminalGone', 'Closed. Its terminal process has ended')
        : t('fleet.chatRooms.chips.cannotReopen', 'Closed. This tab cannot open again')
  return (
    <span
      data-chat-tab-chip={chip.tabId}
      data-chip-state={chip.open ? 'open' : 'closed'}
      className={cn(
        'inline-flex h-6 max-w-56 min-w-0 items-center rounded-md border text-xs',
        chip.open
          ? 'border-transparent bg-muted text-foreground hover:bg-accent'
          : 'border-dashed border-border text-muted-foreground',
        chip.shown && 'border-ring/60 bg-accent',
        !disabled && !chip.open && 'hover:bg-muted/60 hover:text-foreground'
      )}
    >
      <button
        type="button"
        title={hint}
        aria-label={
          chip.open
            ? t('fleet.chatRooms.chips.openLabel', '{{title}}, open', { title: chip.title })
            : t('fleet.chatRooms.chips.closedLabel', '{{title}}, closed', { title: chip.title })
        }
        disabled={disabled}
        onClick={() => onOpen(chip)}
        className={cn(
          'flex h-full min-w-0 items-center gap-1.5 rounded-md pl-2 disabled:cursor-default',
          chip.open ? 'pr-1' : 'pr-2',
          FOCUS_RING
        )}
      >
        <Icon className="size-3 shrink-0 opacity-80" aria-hidden />
        <span className="truncate">{chip.title}</span>
        {chip.by === 'user' ? (
          <span className="shrink-0 rounded-sm bg-background/60 px-1 text-3xs text-muted-foreground">
            {t('fleet.chatRooms.chips.you', 'you')}
          </span>
        ) : null}
      </button>
      {chip.open ? (
        <button
          type="button"
          aria-label={t('fleet.chatRooms.chips.close', 'Close {{title}}', { title: chip.title })}
          title={t('fleet.chatRooms.chips.closeHint', 'Close')}
          onClick={() => onClose(chip)}
          className={cn(
            'mr-0.5 flex size-4 shrink-0 items-center justify-center rounded-sm text-muted-foreground opacity-60 hover:bg-background/60 hover:opacity-100',
            FOCUS_RING
          )}
        >
          <X className="size-3" aria-hidden />
        </button>
      ) : null}
    </span>
  )
}
