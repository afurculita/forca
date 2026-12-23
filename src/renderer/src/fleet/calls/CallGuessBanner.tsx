// Forca fork: "Looks like <project>" over a new call, with one click to confirm
// (fleet/plans/calls.md, phase 3).
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import type { CallWithGuess } from '../../../../shared/fleet/calls/call-guess'
import { callsClient } from './calls-client'
import type { OwnerChoice } from './call-labels'

export function CallGuessBanner({
  call,
  projects
}: {
  call: CallWithGuess | undefined
  projects: readonly OwnerChoice[]
}): React.JSX.Element | null {
  const t = useTranslate()
  const guess = call?.owner === null ? call.guess : null
  const project = guess ? projects.find((entry) => entry.id === guess.owner) : undefined
  if (!call || !guess || !project) {
    return null
  }
  const confirm = (): void => {
    callsClient.update(call.id, { owner: guess.owner }).catch((cause: unknown) => {
      toast.error(cause instanceof Error ? cause.message : String(cause))
    })
  }
  return (
    <div
      className="flex items-center gap-3 border-b border-border px-6 py-2 text-sm"
      data-testid="fleet-call-guess"
    >
      <span className="min-w-0 flex-1 truncate">
        <span className="font-medium">
          {t('fleet.calls.guess.title', 'Looks like {{project}}', { project: project.name })}
        </span>
        <span className="text-muted-foreground"> · {guess.reasons.join(' · ')}</span>
      </span>
      <Button type="button" size="sm" onClick={confirm}>
        {t('fleet.calls.guess.confirm', 'Confirm')}
      </Button>
    </div>
  )
}
