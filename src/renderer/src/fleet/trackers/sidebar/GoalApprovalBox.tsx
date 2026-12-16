// Forca fork: a draft goal's Approve and Send back, in the sidebar and on the goal page
// (fleet/plans/work-in-forca.md, phase D).
import { useState } from 'react'
import type React from 'react'
import { cn } from '@/lib/class-names'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useTranslate } from '@/i18n/use-translate'
import type { FleetGoal } from '../../../../../shared/fleet/trackers/goal-types'
import type { FleetTrackersClient } from '../fleet-trackers-client'
import { approveGoal, sendGoalBack } from './goal-approval-actions'

export function GoalApprovalBox({
  client,
  goal,
  compact = false
}: {
  client: FleetTrackersClient
  goal: FleetGoal
  /** The sidebar's narrow version. */
  compact?: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const [writing, setWriting] = useState(false)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const approve = async (): Promise<void> => {
    setBusy(true)
    await approveGoal(client, goal)
    setBusy(false)
  }
  const sendBack = async (): Promise<void> => {
    setBusy(true)
    const sent = await sendGoalBack(client, goal, note)
    setBusy(false)
    if (sent) {
      setNote('')
      setWriting(false)
    }
  }
  const size = compact ? 'text-[11.5px]' : 'text-xs'
  return (
    <div
      data-forca-goal-approval={goal.id}
      className={cn(
        'flex flex-col gap-1.5 rounded-md border border-status-warning-border bg-status-warning-background',
        compact ? 'p-1.5' : 'max-w-xl p-3'
      )}
    >
      <p className={cn(size, 'text-muted-foreground')}>
        {goal.sentBack
          ? t('fleet.goalApproval.sentBackLine', 'Sent back: {{note}}', { note: goal.sentBack })
          : t(
              'fleet.goalApproval.draftLine',
              'Draft plan. Read it, then approve it or send it back.'
            )}
      </p>
      {writing ? (
        <Textarea
          value={note}
          autoFocus
          onChange={(event) => setNote(event.target.value)}
          placeholder={t('fleet.goalApproval.notePlaceholder', 'What should change?')}
          rows={compact ? 2 : 3}
          className={compact ? 'min-h-0' : undefined}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
              event.preventDefault()
              void sendBack()
            }
          }}
        />
      ) : null}
      <div className="flex justify-end gap-1.5">
        {writing ? (
          <>
            <Button size="xs" variant="ghost" disabled={busy} onClick={() => setWriting(false)}>
              {t('fleet.goalApproval.cancel', 'Cancel')}
            </Button>
            <Button size="xs" disabled={busy || !note.trim()} onClick={() => void sendBack()}>
              {t('fleet.goalApproval.send', 'Send back')}
            </Button>
          </>
        ) : (
          <>
            <Button size="xs" variant="outline" disabled={busy} onClick={() => setWriting(true)}>
              {t('fleet.goalApproval.sendBack', 'Send back')}
            </Button>
            <Button size="xs" disabled={busy} onClick={() => void approve()}>
              {t('fleet.goalApproval.approve', 'Approve')}
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
