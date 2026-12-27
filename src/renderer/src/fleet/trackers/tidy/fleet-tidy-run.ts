// Forca fork: one tidy pass on this host, and a receipt with Undo for each change it made
// (fleet/plans/task-keys-features.md, phase 5). Task resets from one pass share one receipt.
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import type { TidyReceipt } from '../../../../../shared/fleet/trackers/tidy-types'
import { errorText, fleetTrackersClient, type FleetTrackersClient } from '../fleet-trackers-client'
import { notifyFleetTasksChanged } from '../work/fleet-task-change-events'

const SHOWN_NAMES = 3

export function receiptText(receipt: TidyReceipt): { title: string; description: string } {
  if (receipt.kind === 'task-reset') {
    return {
      title: translate('fleet.tidy.taskReset', '{{key}} went back to To do', {
        key: receipt.task.key
      }),
      description: translate(
        'fleet.tidy.taskResetWhy',
        'Its chats have ended and nothing changed for a day. A comment on the task says so.'
      )
    }
  }
  const names = receipt.plans.map((plan) => plan.name)
  return {
    title:
      receipt.plans.length === 1
        ? translate('fleet.tidy.planClosed', 'Closed the finished plan {{name}}', {
            name: names[0]
          })
        : translate('fleet.tidy.plansClosed', 'Closed {{count}} finished plans', {
            count: receipt.plans.length
          }),
    description:
      receipt.plans.length === 1
        ? translate('fleet.tidy.planClosedWhy', 'All its tasks are closed.')
        : namesText(names)
  }
}

type ResetReceipt = Extract<TidyReceipt, { kind: 'task-reset' }>

function namesText(names: readonly string[]): string {
  const shown = names.slice(0, SHOWN_NAMES)
  const more = names.length - shown.length
  return more > 0
    ? translate('fleet.tidy.plansClosedMore', '{{names}} and {{more}} more', {
        names: shown.join(', '),
        more
      })
    : shown.join(', ')
}

/** Several tasks reset in one pass read as one receipt, so they never crowd out other toasts. */
function resetsText(resets: readonly ResetReceipt[]): { title: string; description: string } {
  return {
    title: translate('fleet.tidy.tasksReset', '{{count}} tasks went back to To do', {
      count: resets.length
    }),
    description: `${namesText(resets.map((receipt) => receipt.task.key))}. ${translate(
      'fleet.tidy.tasksResetWhy',
      'Their chats have ended and nothing changed for a day. A comment on each task says so.'
    )}`
  }
}

async function undoAll(client: FleetTrackersClient, ids: readonly string[]): Promise<void> {
  // One at a time: each undo rewrites the same task and tidy files.
  for (const id of ids) {
    await client.undoTidy(id)
  }
}

function showReceipt(
  client: FleetTrackersClient,
  text: { title: string; description: string },
  ids: readonly string[]
): void {
  toast.success(text.title, {
    description: text.description,
    duration: 15_000,
    action: {
      label: translate('fleet.tidy.undo', 'Undo'),
      onClick: () => {
        undoAll(client, ids)
          .then(notifyFleetTasksChanged)
          .catch((error: unknown) =>
            toast.error(translate('fleet.tidy.undoFailed', 'Could not undo'), {
              description: errorText(error)
            })
          )
      }
    }
  })
}

export async function runFleetTidy(): Promise<void> {
  const client = fleetTrackersClient({ kind: 'local' })
  const receipts = await client.tidy()
  const resets = receipts.filter(
    (receipt): receipt is ResetReceipt => receipt.kind === 'task-reset'
  )
  for (const receipt of receipts) {
    if (receipt.kind !== 'task-reset' || resets.length === 1) {
      showReceipt(client, receiptText(receipt), [receipt.id])
    }
  }
  if (resets.length > 1) {
    showReceipt(
      client,
      resetsText(resets),
      resets.map((receipt) => receipt.id)
    )
  }
}
