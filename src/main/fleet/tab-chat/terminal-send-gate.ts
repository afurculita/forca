// Forca fork: holds `orca terminal send` writes to a terminal handed to a chat agent until the
// person answers (fleet/plans/tab-chat.md, step 5). No Electron here: the window side sets the
// asker, so headless runtimes simply never guard a terminal.
import { randomUUID } from 'node:crypto'
import type {
  TerminalSendApprovalRequest,
  TerminalSendDecision
} from '../../../shared/fleet/tab-chat/terminal-send-approval'

/** A hand-off covers the agent's work for a while, then sends go through unasked again. */
export const TERMINAL_GUARD_MS = 2 * 60 * 60_000
/** Under the CLI's 6-minute wait for `terminal.send`, so the agent hears why nothing ran. */
export const TERMINAL_ASK_MS = 5 * 60_000

type Guard = { worktreeId: string; tabId: string; allowed: boolean; expiresAt: number }
type Asker = (
  request: TerminalSendApprovalRequest,
  signal: AbortSignal
) => Promise<TerminalSendDecision>
type SendAction = { text?: string; enter?: boolean }
type SendOptions = { inputSource?: string; inputKind?: string; bypassPluginHooks?: true }

const guards = new Map<string, Guard>()
const tails = new Map<string, Promise<unknown>>()
let asker: Asker | null = null

export class TerminalSendSkippedError extends Error {}

export function setTerminalSendAsker(next: Asker | null): void {
  asker = next
}

/** A new hand-off: every agent send to this terminal asks again, for the next two hours. */
export function guardTerminalSends(
  handle: string,
  owner: { worktreeId: string; tabId: string }
): void {
  if (!asker) {
    // A runtime with no Forca window (a server) cannot ask anyone: refuse rather than run unasked.
    throw new Error('Approving agent commands needs a terminal on this computer.')
  }
  guards.set(handle, { ...owner, allowed: false, expiresAt: Date.now() + TERMINAL_GUARD_MS })
}

function liveGuard(handle: string): Guard | null {
  const guard = guards.get(handle)
  if (guard && guard.expiresAt < Date.now()) {
    guards.delete(handle)
    return null
  }
  return guard ?? null
}

async function ask(handle: string, guard: Guard, action: SendAction): Promise<void> {
  // Allowed while this send waited in line behind an earlier one.
  if (guard.allowed) {
    return
  }
  if (!asker) {
    throw new TerminalSendSkippedError(
      'No Forca window is open to approve this command; it was not sent.'
    )
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TERMINAL_ASK_MS)
  let decision: TerminalSendDecision
  try {
    decision = await asker(
      {
        requestId: randomUUID(),
        worktreeId: guard.worktreeId,
        tabId: guard.tabId,
        text: action.text ?? '',
        enter: action.enter === true
      },
      controller.signal
    )
  } finally {
    clearTimeout(timer)
  }
  if (controller.signal.aborted) {
    throw new TerminalSendSkippedError(
      'The person did not answer within 5 minutes, so the command was not sent. Ask them in the chat.'
    )
  }
  if (decision === 'skip') {
    throw new TerminalSendSkippedError('The person skipped this command, so it was not sent.')
  }
  if (decision === 'allow-rest' && guards.get(handle) === guard) {
    guard.allowed = true
  }
}

/**
 * The wait before a write, or null when the write needs none. Only the CLI's and Orca's own text
 * sends wait; a person's typing never does. Sends to one terminal are asked about in order.
 */
export function fleetTerminalSendHold(
  handle: string,
  action: SendAction,
  options: SendOptions
): Promise<void> | null {
  const guard = liveGuard(handle)
  const programmatic = options.inputSource === undefined || options.inputSource === 'programmatic'
  if (
    !guard ||
    !programmatic ||
    options.bypassPluginHooks ||
    options.inputKind === 'query-reply' ||
    !action.text
  ) {
    return null
  }
  const previous = tails.get(handle)
  if (guard.allowed && !previous) {
    return null
  }
  const run = (): Promise<void> =>
    ask(handle, guard, action).finally(() => {
      // Cleared before the caller resumes, so a send right after an answer sees an empty line.
      if (tails.get(handle) === tail) {
        tails.delete(handle)
      }
    })
  const hold = (previous ?? Promise.resolve()).then(run, run)
  const tail: Promise<unknown> = hold.catch(() => {})
  tails.set(handle, tail)
  return hold
}
