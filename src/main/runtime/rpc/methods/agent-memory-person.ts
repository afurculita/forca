// Who may change what only the person decides: keep inbox facts, undo, set where memory syncs.
import { typedByOf } from '../callers/rpc-caller-typed-by'
import { InvalidArgumentError, type RpcContext } from '../core'

/** The person at their own window or phone; an agent's `orca` CLI never is. */
export function isPerson(context: RpcContext): boolean {
  const by = typedByOf(context)?.by
  return by === 'host' || by === 'device'
}

export function requirePerson(context: RpcContext, what: string): void {
  if (!isPerson(context)) {
    throw new InvalidArgumentError(
      `Only the person can ${what}, in Settings → Memory. Orca can't tell your terminal from an agent's.`
    )
  }
}
