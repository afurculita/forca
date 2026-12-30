// Forca fork: `fleetCalls.*`, the calls store behind `orca calls` and the Calls page
// (fleet/plans/calls.md, phases 1 to 3).
import { isAbsolute, resolve, sep } from 'node:path'
import { defineMethod, notShared, type RpcContext } from '../../core'
import {
  FleetCallsReviewParams,
  FleetCallIdParams,
  FleetCallsConfigParams,
  FleetCallsImportParams,
  FleetCallsListParams,
  FleetCallsUpdateParams
} from '../../../../../shared/rpc-contract/fleet/fleet-calls-params'
import { CALL_OWNER_YOU, type CallMeta } from '../../../../../shared/fleet/calls/call-types'
import { isCallFileName, parseCallFile } from '../../../../../shared/fleet/calls/parse-call-file'
import {
  CallUserError,
  callsRoot,
  importCall,
  listCalls,
  readCall,
  readCallsConfig,
  updateCall,
  updateCallsConfig
} from '../../../../fleet/calls/calls-store'
import { readCallExtract, reviewCallItems } from '../../../../fleet/calls/calls-extract-store'
import { scanKrispFolder } from '../../../../fleet/calls/krisp-scan'
import { extractCall } from '../../../../fleet/calls/call-extract-run'
import { applyCall } from '../../../../fleet/calls/call-apply'
import { autoApplyCall, shouldAutoApply } from '../../../../fleet/calls/call-auto-apply'
import { readCallGuess, refreshCallGuesses } from '../../../../fleet/calls/call-guess-run'
import { FLEET_CALLS_FIND_METHODS } from './fleet-calls-find'
import type { CallExtractHost } from '../../../../fleet/calls/call-extract-run'
import type { CallWithGuess } from '../../../../../shared/fleet/calls/call-guess'
import {
  noteFleetCallsChanged,
  noteFleetCallsConfigChanged
} from '../../../../fleet/calls/calls-change-notify'

/** "you", a repo id, or null. A repo must be in Orca on this host. */
function checkOwner(owner: string | null | undefined, context: RpcContext): void {
  if (owner === undefined || owner === null || owner === CALL_OWNER_YOU) {
    return
  }
  if (!context.runtime.parts.catalog.listRepos().some((repo) => repo.id === owner)) {
    throw new CallUserError('That project is not in Orca on this host.')
  }
}

/** Notes and transcripts must never land inside a repo (fleet/plans/calls.md, Hard limits). */
function checkOutsideRepos(folder: string, context: RpcContext): void {
  if (!isAbsolute(folder)) {
    throw new CallUserError('Use a full folder path.')
  }
  const target = resolve(folder)
  for (const repo of context.runtime.parts.catalog.listRepos()) {
    const repoPath = resolve(repo.path)
    if (target === repoPath || target.startsWith(repoPath + sep)) {
      throw new CallUserError(
        `That folder is inside the ${repo.displayName} repo. Pick one outside every repo.`
      )
    }
  }
}

function extractHost(context: RpcContext): CallExtractHost {
  return {
    getSettings: () => context.runtime.parts.host.requireStore().getSettings(),
    getAgentEnvironment: () =>
      context.runtime.parts.host.accounts.getCommitMessageAgentEnvironment(),
    listRepos: () => context.runtime.parts.catalog.listRepos()
  }
}

async function withGuesses(root: string, calls: CallMeta[]): Promise<CallWithGuess[]> {
  return Promise.all(
    calls.map(async (call) => ({
      ...call,
      guess: call.owner === null ? ((await readCallGuess(root, call.id))?.guess ?? null) : null
    }))
  )
}

/** Guesses run after the answer; the page refreshes when new ones are saved. */
function guessInBackground(root: string, calls: CallMeta[], context: RpcContext): void {
  void refreshCallGuesses(root, calls, context.runtime.parts.catalog.listRepos())
    .then((made) => made > 0 && noteFleetCallsChanged(null))
    .catch((cause: unknown) => console.warn('[calls] project guess failed', cause))
}

/** A call given to a project with auto-apply on goes out after the answer. */
function autoApplyInBackground(root: string, id: string, context: RpcContext): void {
  void shouldAutoApply(root, id, context.runtime.parts.catalog.listRepos())
    .then(async (should) => {
      if (should && (await autoApplyCall(extractHost(context), root, id))) {
        noteFleetCallsChanged(null)
      }
    })
    .catch((cause: unknown) => console.warn('[calls] auto-apply failed', cause))
}

export const FLEET_CALLS_METHODS = [
  defineMethod({
    name: 'fleetCalls.list',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetCallsListParams,
    handler: async (params, context) => {
      const root = callsRoot()
      const calls = await listCalls(root)
      guessInBackground(root, calls, context)
      return {
        calls: await withGuesses(
          root,
          calls.filter(
            (call) =>
              (params.owner === undefined || call.owner === params.owner) &&
              (params.state === undefined || call.state === params.state)
          )
        )
      }
    }
  }),
  defineMethod({
    name: 'fleetCalls.show',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetCallIdParams,
    handler: async (params) => readCall(callsRoot(), params.id)
  }),
  defineMethod({
    name: 'fleetCalls.import',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetCallsImportParams,
    handler: async (params, context) => {
      if (!isCallFileName(params.fileName)) {
        throw new CallUserError('Import a .vtt, .srt, .txt or .md transcript.')
      }
      checkOwner(params.owner, context)
      const parsed = parseCallFile(params.fileName, params.text)
      if (parsed.transcript.segments.length === 0) {
        throw new CallUserError('That file has no transcript lines.')
      }
      const result = await importCall(callsRoot(), {
        source: 'file',
        // The same file text imported twice is the same call.
        sourceKey: `${params.fileName}:${params.text.length}:${params.text.slice(0, 2000)}`,
        parsed,
        fallbackTitle: params.fileName,
        owner: params.owner ?? null,
        original: { name: params.fileName, text: params.text }
      })
      return noteFleetCallsChanged(result)
    }
  }),
  defineMethod({
    name: 'fleetCalls.update',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetCallsUpdateParams,
    handler: async (params, context) => {
      checkOwner(params.owner, context)
      const { id, ...patch } = params
      const root = callsRoot()
      const call = await updateCall(root, id, patch)
      if (patch.owner) {
        autoApplyInBackground(root, id, context)
      }
      return noteFleetCallsChanged({ call })
    }
  }),
  defineMethod({
    name: 'fleetCalls.scan',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: null,
    handler: async () => {
      const root = callsRoot()
      const config = await readCallsConfig(root)
      const krisp = await scanKrispFolder(root, config.krisp.folder)
      return krisp.added.length > 0 ? noteFleetCallsChanged({ krisp }) : { krisp }
    }
  }),
  defineMethod({
    name: 'fleetCalls.config',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('settings-write'),
    params: FleetCallsConfigParams,
    handler: async (params, context) => {
      if (params.repoId !== undefined) {
        checkOwner(params.repoId, context)
      }
      if (params.project?.notesFolder) {
        checkOutsideRepos(params.project.notesFolder, context)
      }
      const changes = Object.keys(params).length > 0
      const root = callsRoot()
      const config = changes ? await updateCallsConfig(root, params) : await readCallsConfig(root)
      if (params.krispEnabled !== undefined || params.krispFolder !== undefined) {
        noteFleetCallsConfigChanged()
      }
      return { config }
    }
  }),
  defineMethod({
    name: 'fleetCalls.extract',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetCallIdParams,
    handler: async (params, context) => {
      const extract = await extractCall(extractHost(context), callsRoot(), params.id)
      return noteFleetCallsChanged({ extract })
    }
  }),
  defineMethod({
    name: 'fleetCalls.items',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetCallIdParams,
    handler: async (params) => ({ extract: await readCallExtract(callsRoot(), params.id) })
  }),
  defineMethod({
    name: 'fleetCalls.review',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetCallsReviewParams,
    handler: async (params) => {
      const extract = await reviewCallItems(
        callsRoot(),
        params.id,
        params.changes.map(({ itemId, ...patch }) => ({ itemId, patch }))
      )
      return noteFleetCallsChanged({ extract })
    }
  }),
  defineMethod({
    name: 'fleetCalls.apply',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetCallIdParams,
    handler: async (params, context) =>
      noteFleetCallsChanged(
        await applyCall(callsRoot(), params.id, () => context.runtime.parts.catalog.listRepos())
      )
  }),
  ...FLEET_CALLS_FIND_METHODS
]
