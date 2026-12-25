// Forca fork: calls the `fleetCalls.*` runtime methods on this Mac (fleet/plans/calls.md).
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type { RpcMethodName } from '../../../../shared/rpc-contract/rpc-params-catalog.generated'
import type { CallMeta, CallState, CallTranscript } from '../../../../shared/fleet/calls/call-types'
import type { CallsConfig } from '../../../../shared/fleet/calls/calls-config'
import type { CallExtract, CallItemReview } from '../../../../shared/fleet/calls/call-items'
import type { CallWithGuess } from '../../../../shared/fleet/calls/call-guess'
import type {
  CallPrep,
  CallSearchHit,
  CallUpcomingResult
} from '../../../../shared/fleet/calls/call-find-types'

const call = <T>(method: string, params?: unknown, timeoutMs = 30_000) =>
  callRuntimeRpc<T>({ kind: 'local' }, `fleetCalls.${method}` as RpcMethodName, params, {
    timeoutMs
  })

export const callsClient = {
  list: () => call<{ calls: CallWithGuess[] }>('list', {}).then((result) => result.calls),
  show: (id: string) => call<{ meta: CallMeta; transcript: CallTranscript }>('show', { id }),
  importFile: (fileName: string, text: string) =>
    call<{ meta: CallMeta; added: boolean }>('import', { fileName, text }),
  update: (
    id: string,
    patch: { owner?: string | null; state?: CallState; speakerNames?: Record<string, string> }
  ) => call<{ call: CallMeta }>('update', { id, ...patch }).then((result) => result.call),
  scan: () =>
    call<{ krisp: { folder: string; found: boolean; added: string[]; skipped: number } }>('scan'),
  config: () => call<{ config: CallsConfig }>('config', {}).then((result) => result.config),
  // A long call takes Sonnet a minute or two; the run itself stops at ten.
  extract: (id: string) =>
    call<{ extract: CallExtract }>('extract', { id }, 11 * 60_000).then((result) => result.extract),
  items: (id: string) =>
    call<{ extract: CallExtract | null }>('items', { id }).then((result) => result.extract),
  review: (
    id: string,
    changes: { itemId: string; review?: CallItemReview; text?: string; due?: string | null }[]
  ) => call<{ extract: CallExtract }>('review', { id, changes }).then((result) => result.extract),
  apply: (id: string) =>
    call<{ extract: CallExtract; applied: number; notesPath: string }>('apply', { id }, 120_000),
  search: (query: string) =>
    call<{ hits: CallSearchHit[] }>('search', { query }).then((result) => result.hits),
  prep: (owner: string) =>
    call<{ prep: CallPrep }>('prep', { owner }).then((result) => result.prep),
  upcoming: () => call<CallUpcomingResult>('upcoming')
}
