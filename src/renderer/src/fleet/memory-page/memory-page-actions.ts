// Forca fork: the Memory page's changes that answer with a toast: Forget offers Undo, and a refused
// save says why.
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { memoryErrorMessage } from '@/components/settings/memory/memory-settings-rpc'
import { memoryPageRpc } from './memory-page-rpc'

/** Runs a change, then refreshes the page; a failure shows as a toast. */
export async function memoryChange(
  work: () => Promise<unknown>,
  refresh: () => Promise<void>
): Promise<boolean> {
  try {
    await work()
    await refresh()
    return true
  } catch (caught) {
    toast.error(memoryErrorMessage(caught))
    return false
  }
}

export async function forgetWithUndo(
  scopeKey: string,
  fact: { words: string; text: string },
  refresh: () => Promise<void>
): Promise<void> {
  let historyId: string | null = null
  const done = await memoryChange(async () => {
    historyId = (await memoryPageRpc.forget(scopeKey, fact.words)).historyId ?? null
  }, refresh)
  if (!done) {
    return
  }
  const short = fact.text.length > 60 ? `${fact.text.slice(0, 57)}…` : fact.text
  toast(translate('fleet.memoryPage.forgot', 'Forgot “{{fact}}”', { fact: short }), {
    action: historyId
      ? {
          label: translate('fleet.memoryPage.undo', 'Undo'),
          onClick: () => {
            const id = historyId
            if (id) {
              void memoryChange(() => memoryPageRpc.undo(id), refresh)
            }
          }
        }
      : undefined
  })
}

/** What the person sees when a save is refused rather than an error. */
export function refusedMessage(result: unknown): string | null {
  const status =
    typeof result === 'object' && result !== null && 'status' in result ? result.status : null
  return status === 'refused'
    ? translate('fleet.memoryPage.refused', 'Not saved: it repeats a fact, or looks like a secret.')
    : status === 'inbox'
      ? translate('fleet.memoryPage.queued', 'Waiting in your inbox for your OK.')
      : null
}
