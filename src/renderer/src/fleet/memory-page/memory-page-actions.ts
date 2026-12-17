// Forca fork: the Memory page's changes. Each runs once at a time (a second click waits for the
// first), refreshes the page after, and says what went wrong where the person is looking.
import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { memoryErrorMessage } from '@/components/settings/memory/memory-settings-rpc'
import { memoryPageRpc } from './memory-page-rpc'

export type MemoryOutcome<T> = { ok: true; value: T } | { ok: false; error: string }

/** Runs `work`, then refreshes the page. Never throws: a failure comes back as its message. */
export async function memoryChange<T>(
  work: () => Promise<T>,
  refresh: () => Promise<void>
): Promise<MemoryOutcome<T>> {
  try {
    const value = await work()
    await refresh().catch(() => undefined)
    return { ok: true, value }
  } catch (caught) {
    return { ok: false, error: memoryErrorMessage(caught) }
  }
}

// Module level because React Compiler skips try/finally inside a hook.
async function runOnce<T>(
  running: { current: boolean },
  setBusy: (busy: boolean) => void,
  work: () => Promise<T>
): Promise<T | undefined> {
  if (running.current) {
    return undefined
  }
  running.current = true
  setBusy(true)
  try {
    return await work()
  } finally {
    running.current = false
    setBusy(false)
  }
}

/** A component's changes, one at a time: `busy` is true while one runs, and extra clicks are dropped. */
export function useMemoryBusy() {
  const running = useRef(false)
  const [busy, setBusy] = useState(false)
  const run = useCallback(
    <T>(work: () => Promise<T>): Promise<T | undefined> => runOnce(running, setBusy, work),
    []
  )
  return { busy, run }
}

export async function forgetWithUndo(
  scopeKey: string,
  fact: { words: string; text: string },
  refresh: () => Promise<void>
): Promise<void> {
  const done = await memoryChange(
    async () => (await memoryPageRpc.forget(scopeKey, fact.words)).historyId ?? null,
    refresh
  )
  if (!done.ok) {
    toast.error(done.error)
    return
  }
  const historyId = done.value
  const short = fact.text.length > 60 ? `${fact.text.slice(0, 57)}…` : fact.text
  toast(translate('fleet.memoryPage.forgot', 'Forgot “{{fact}}”', { fact: short }), {
    action: historyId
      ? {
          label: translate('fleet.memoryPage.undo', 'Undo'),
          onClick: () => {
            void memoryChange(() => memoryPageRpc.undo(historyId), refresh).then((undone) => {
              if (!undone.ok) {
                toast.error(undone.error)
              }
            })
          }
        }
      : undefined
  })
}

/** Why a save did not land, or null when it did. */
export function refusedMessage(result: unknown): string | null {
  const status =
    typeof result === 'object' && result !== null && 'status' in result ? result.status : null
  return status === 'refused'
    ? translate('fleet.memoryPage.refused', 'Not saved: it repeats a fact, or looks like a secret.')
    : null
}

/** A save the inbox holds for the person's OK. */
export function queuedForInbox(result: unknown): boolean {
  return typeof result === 'object' && result !== null && 'status' in result
    ? result.status === 'inbox'
    : false
}
