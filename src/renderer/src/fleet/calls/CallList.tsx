// Forca fork: the left side of the Calls page, newest first, grouped into what needs you and the rest.
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import type { CallWithGuess } from '../../../../shared/fleet/calls/call-guess'
import { callLength, callWhen, ownerLabel, type OwnerChoice } from './call-labels'

export type CallFilter = 'inbox' | 'all' | 'ignored' | 'prep'

export function filterCalls(calls: readonly CallWithGuess[], filter: CallFilter): CallWithGuess[] {
  switch (filter) {
    case 'inbox':
      return calls.filter((call) => call.state === 'new')
    case 'ignored':
      return calls.filter((call) => call.state === 'ignored')
    case 'all':
    case 'prep':
      return calls.filter((call) => call.state !== 'ignored')
  }
}

export function CallList({
  calls,
  selectedId,
  projects,
  onSelect
}: {
  calls: readonly CallWithGuess[]
  selectedId: string | null
  projects: readonly OwnerChoice[]
  onSelect: (id: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const words = {
    you: t('fleet.calls.owner.you', 'You'),
    none: t('fleet.calls.owner.none', 'No project yet')
  }
  return (
    <ul className="flex flex-col gap-0.5" data-testid="fleet-calls-list">
      {calls.map((call) => {
        const length = callLength(call)
        return (
          <li key={call.id}>
            <button
              type="button"
              onClick={() => onSelect(call.id)}
              aria-current={call.id === selectedId ? 'true' : undefined}
              className={cn(
                'flex w-full flex-col gap-0.5 rounded-md px-3 py-2 text-left hover:bg-accent/60',
                call.id === selectedId && 'bg-accent'
              )}
            >
              <span className="truncate text-sm font-medium">{call.title}</span>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span>{callWhen(call)}</span>
                {length ? <span>· {length}</span> : null}
                <span>·</span>
                <span className={cn(call.owner === null && 'font-medium text-foreground')}>
                  {call.owner === null && call.guess
                    ? t('fleet.calls.guess.short', 'Looks like {{project}}', {
                        project: ownerLabel(call.guess.owner, projects, words)
                      })
                    : ownerLabel(call.owner, projects, words)}
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
