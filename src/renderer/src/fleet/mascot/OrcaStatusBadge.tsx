import type React from 'react'
import { X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { OrcaMascot } from './OrcaMascot'

/**
 * Forca fork: a small orca beside a space's name. While chats run it types ("2 working"); once
 * they are all done it jumps through the hoop ("2 done"), until those chats leave Today.
 * Keyed on pose and count, so it moves again whenever either changes and rests in between.
 */
export function OrcaStatusBadge({
  working,
  done,
  filter = null,
  onToggle,
  onClear
}: {
  working: number
  done: number
  /** The chats the sidebar is filtered to; the badge shows as a pressed chip. */
  filter?: 'working' | 'done' | null
  /** Makes the badge a button that filters the sidebar's chats to what it counts. */
  onToggle?: () => void
  onClear?: () => void
}): React.JSX.Element | null {
  const t = useTranslate()
  if (working === 0 && done === 0 && !filter) {
    return null
  }
  const pose = filter ?? (working > 0 ? 'working' : 'done')
  const count = pose === 'working' ? working : done
  const label =
    pose === 'working'
      ? t('fleet.spaces.workingCount', '{{count}} working', { count })
      : t('fleet.spaces.doneCount', '{{count}} done', { count })
  if (onToggle) {
    const chats =
      pose === 'working'
        ? t('fleet.spaces.filter.working', 'working chats')
        : t('fleet.spaces.filter.done', 'finished chats')
    const action = filter
      ? t('fleet.spaces.filter.showAll', 'Showing only {{chats}}. Show all chats', { chats })
      : t('fleet.spaces.filter.showOnly', 'Show only {{chats}}', { chats })
    return (
      <span
        data-forca-space-status={pose}
        data-pressed={filter ? 'true' : undefined}
        className={cn(
          'ms-auto flex shrink-0 items-center rounded-full text-[11px] text-muted-foreground',
          filter && 'bg-accent text-foreground ring-1 ring-border'
        )}
      >
        <button
          type="button"
          aria-pressed={Boolean(filter)}
          aria-label={`${label}. ${action}`}
          title={action}
          data-forca-space-status-button
          onClick={onToggle}
          className="flex items-center gap-1 rounded-full pe-1 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <OrcaMascot key={`${pose}-${count}`} pose={pose} size={22} />
          <span>{label}</span>
        </button>
        {filter ? (
          <button
            type="button"
            data-forca-space-status-clear
            aria-label={t('fleet.spaces.filter.clear', 'Clear filter')}
            onClick={onClear}
            className="flex items-center gap-0.5 rounded-full pe-1.5 ps-0.5 text-[10.5px] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X aria-hidden className="size-3" />
            {t('fleet.spaces.filter.clearShort', 'Clear')}
          </button>
        ) : null}
      </span>
    )
  }
  return (
    <span
      data-forca-space-status={pose}
      title={label}
      className="ms-auto flex shrink-0 items-center gap-1 text-[11px] text-muted-foreground"
    >
      <OrcaMascot key={`${pose}-${count}`} pose={pose} size={22} />
      <span>{label}</span>
    </span>
  )
}
