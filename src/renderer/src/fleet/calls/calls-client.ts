// Forca fork: calls the `fleetCalls.*` runtime methods on this Mac (fleet/plans/calls.md).
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type { CallMeta, CallState, CallTranscript } from '../../../../shared/fleet/calls/call-types'
import type { CallsConfig } from '../../../../shared/fleet/calls/calls-config'

const call = <T>(method: string, params?: unknown) =>
  callRuntimeRpc<T>({ kind: 'local' }, `fleetCalls.${method}`, params, { timeoutMs: 30_000 })

export const callsClient = {
  list: () => call<{ calls: CallMeta[] }>('list', {}).then((result) => result.calls),
  show: (id: string) => call<{ meta: CallMeta; transcript: CallTranscript }>('show', { id }),
  importFile: (fileName: string, text: string) =>
    call<{ meta: CallMeta; added: boolean }>('import', { fileName, text }),
  update: (
    id: string,
    patch: { owner?: string | null; state?: CallState; speakerNames?: Record<string, string> }
  ) => call<{ call: CallMeta }>('update', { id, ...patch }).then((result) => result.call),
  scan: () =>
    call<{ krisp: { folder: string; found: boolean; added: string[]; skipped: number } }>('scan'),
  config: () => call<{ config: CallsConfig }>('config', {}).then((result) => result.config)
}
