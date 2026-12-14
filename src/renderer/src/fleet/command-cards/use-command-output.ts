// Forca fork: a command card's live output, read from the chat's host while the card shows.
import { useEffect, useState } from 'react'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { CommandOutputTail } from '../../../../shared/fleet/command-output/command-output-text'

// While it runs, the output is read again this often; a file not found yet, less often.
const LIVE_MS = 2_000
const MISSING_MS = 10_000
const OPEN_BYTES = 16 * 1024
const CLOSED_BYTES = 2 * 1024

const seeded = new Map<string, string>()

/** For fixtures: output as if the host had read it. */
export function seedCommandOutput(taskId: string, text: string): void {
  seeded.set(taskId, text)
}

export type CommandOutputView = {
  text: string | null
  /** The host has no output file for this command (another provider, or another host's file). */
  missing: boolean
}

export function useCommandOutput(input: {
  target: RuntimeClientTarget
  taskId: string | null
  live: boolean
  visible: boolean
  open: boolean
}): CommandOutputView {
  const { target, taskId, live, visible, open } = input
  const fixture = taskId ? seeded.get(taskId) : undefined
  const [view, setView] = useState<CommandOutputView>({ text: null, missing: false })
  useEffect(() => {
    if (!taskId || !visible || fixture !== undefined) {
      return
    }
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const read = async () => {
      let next: CommandOutputView
      try {
        const tail = await callRuntimeRpc<CommandOutputTail | null>(
          target,
          'fleetCommandOutput.tail',
          { taskId, bytes: open ? OPEN_BYTES : CLOSED_BYTES },
          { timeoutMs: 10_000 }
        )
        next = tail ? { text: tail.text, missing: false } : { text: null, missing: true }
      } catch {
        next = { text: null, missing: true }
      }
      if (cancelled) {
        return
      }
      setView((previous) =>
        previous.text === next.text && previous.missing === next.missing ? previous : next
      )
      // An ended command's output no longer changes: one read is enough.
      if (live) {
        timer = setTimeout(() => void read(), next.missing ? MISSING_MS : LIVE_MS)
      }
    }
    void read()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [target, taskId, live, visible, open, fixture])
  return fixture === undefined ? view : { text: fixture, missing: false }
}
