// Forca fork: calls the `fleetSessionRecap.*` runtime methods on the chat's host (local or remote).
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type { RpcMethodName } from '../../../../shared/rpc-contract/rpc-params-catalog.generated'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type {
  SessionRecapCatchUp,
  SessionRecapCatchUpInput,
  SessionRecapConfig,
  SessionRecapFacts,
  SessionRecapRecord,
  SessionRecapSummarizeInput
} from '../../../../shared/fleet/session-recap/session-recap-types'

const QUICK = { timeoutMs: 15_000 }
// A summary starts the Claude CLI; the host allows it 75 seconds.
const AI = { timeoutMs: 90_000 }

export function sessionRecapClient(target: RuntimeClientTarget) {
  const call = <T>(method: string, params?: unknown, options = QUICK) =>
    callRuntimeRpc<T>(target, `fleetSessionRecap.${method}` as RpcMethodName, params, options)
  return {
    get: (sessionId: string) => call<SessionRecapRecord>('get', { sessionId }),
    saveFacts: (sessionId: string, facts: SessionRecapFacts) =>
      call<SessionRecapRecord>('saveFacts', { sessionId, facts }),
    summarize: (input: SessionRecapSummarizeInput) =>
      call<SessionRecapRecord>('summarize', input, AI),
    catchUp: (input: SessionRecapCatchUpInput) =>
      call<SessionRecapCatchUp | null>('catchUp', input, AI),
    config: () => call<SessionRecapConfig>('config'),
    setConfig: (change: Partial<SessionRecapConfig>) =>
      call<SessionRecapConfig>('setConfig', change)
  }
}

export type SessionRecapClient = ReturnType<typeof sessionRecapClient>

export function sessionRecapErrorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}
