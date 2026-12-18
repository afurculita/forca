// Forca fork: one tidy pass on this host, and a receipt with Undo for each change it made
// (fleet/plans/task-keys-features.md, phase 5).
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
  const names = receipt.plans.slice(0, SHOWN_NAMES).map((plan) => plan.name)
  const more = receipt.plans.length - names.length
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
        : more > 0
          ? translate('fleet.tidy.plansClosedMore', '{{names}} and {{more}} more', {
              names: names.join(', '),
              more
            })
          : names.join(', ')
  }
}

function showReceipt(client: FleetTrackersClient, receipt: TidyReceipt): void {
  const { title, description } = receiptText(receipt)
  toast.success(title, {
    description,
    duration: 15_000,
    action: {
      label: translate('fleet.tidy.undo', 'Undo'),
      onClick: () => {
        client
          .undoTidy(receipt.id)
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
  for (const receipt of await client.tidy()) {
    showReceipt(client, receipt)
  }
}
