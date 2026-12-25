// Forca fork: one host's agent rules for all projects or one project, read and changed over RPC.
import { useCallback, useEffect, useState } from 'react'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type { RpcMethodName } from '../../../../shared/rpc-contract/rpc-params-catalog.generated'
import { runtimeTargetForOwnerEnvironment } from '@/runtime/rpc/targets/runtime-client-target'
import { extractIpcErrorMessage } from '@/runtime/errors/ipc-error'
import { translate } from '@/i18n/i18n'
import type {
  AgentRuleChangeRefusal,
  AgentRuleChangeResult,
  AgentRuleList,
  AgentRuleLists
} from '../../../../shared/fleet/agent-rules/agent-rules-types'

const TIMEOUT_MS = 15_000

export type AgentRulesSource = {
  /** The host the agents run on: a server's environment id, or null for this app. */
  environmentId: string | null
  /** The project's id on its host; null for every project's rules. */
  repo: string | null
}

type ImportResult = { ok: true; imported: number; rules: AgentRuleLists } | AgentRuleChangeResult

type LoadState = { key: string; rules: AgentRuleLists | null; error: string | null }

function params(repo: string | null) {
  return repo ? { scope: 'project' as const, repo } : { scope: 'all' as const }
}

export function agentRuleRefusalMessage(reason: AgentRuleChangeRefusal): string {
  switch (reason) {
    case 'invalid-rule':
      return translate(
        'fleet.agentRules.invalidRule',
        'This is not a rule. Use Tool or Tool(pattern).'
      )
    case 'duplicate':
      return translate('fleet.agentRules.duplicate', 'This rule is already in the list.')
    case 'not-found':
      return translate('fleet.agentRules.notFound', 'This rule is no longer in the list.')
    case 'unsupported-repo':
      return translate(
        'fleet.agentRules.unsupportedRepo',
        "This project's agents run on another machine, which keeps its own rules."
      )
  }
}

/** `source` null reads nothing (no host, or the host is unavailable). */
export function useAgentRules(source: AgentRulesSource | null) {
  const environmentId = source?.environmentId ?? null
  const repo = source?.repo ?? null
  const key = source ? JSON.stringify([environmentId, repo]) : null
  const [state, setState] = useState<LoadState | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (key === null) {
      return
    }
    let current = true
    void callRuntimeRpc<{ rules: AgentRuleLists | null }>(
      runtimeTargetForOwnerEnvironment(environmentId),
      'agentRules.read',
      params(repo),
      { timeoutMs: TIMEOUT_MS }
    ).then(
      (read) => current && setState({ key, rules: read.rules, error: null }),
      (error: unknown) =>
        current &&
        setState({
          key,
          rules: null,
          error: extractIpcErrorMessage(
            error,
            translate('fleet.agentRules.loadFailed', 'Could not read the rules.')
          )
        })
    )
    return () => {
      current = false
    }
  }, [environmentId, key, repo])

  const shown = state && state.key === key ? state : null

  const call = useCallback(
    <R extends ImportResult>(
      method: string,
      extra: Record<string, string>
    ): Promise<R | string> => {
      if (key === null) {
        return Promise.resolve(
          translate('fleet.agentRules.hostUnavailable', 'This host is not available.')
        )
      }
      setSaving(true)
      return callRuntimeRpc<R>(
        runtimeTargetForOwnerEnvironment(environmentId),
        method as RpcMethodName,
        { ...params(repo), ...extra },
        { timeoutMs: TIMEOUT_MS }
      )
        .then(
          (result) => {
            if (result.rules) {
              const rules = result.rules
              setState((prev) => (prev && prev.key === key ? { ...prev, rules } : prev))
            }
            return result
          },
          (error: unknown) =>
            extractIpcErrorMessage(
              error,
              translate('fleet.agentRules.saveFailed', 'Could not save the rule.')
            )
        )
        .finally(() => setSaving(false))
    },
    [environmentId, key, repo]
  )

  /** Resolves to null when saved, or to the message to show. */
  const change = useCallback(
    (list: AgentRuleList, action: 'add' | 'remove', rule: string): Promise<string | null> =>
      call<AgentRuleChangeResult>('agentRules.change', { list, action, rule }).then((result) =>
        typeof result === 'string'
          ? result
          : result.ok
            ? null
            : agentRuleRefusalMessage(result.reason)
      ),
    [call]
  )

  /** Copies Claude's rules in; resolves to the message to show. */
  const importClaude = useCallback(
    (): Promise<string> =>
      call<ImportResult>('agentRules.importClaude', {}).then((result) => {
        if (typeof result === 'string') {
          return result
        }
        if (!result.ok) {
          return agentRuleRefusalMessage(result.reason)
        }
        const imported = 'imported' in result ? result.imported : 0
        return imported === 0
          ? translate(
              'fleet.agentRules.importNone',
              "Claude's settings have no rules that aren't here yet."
            )
          : translate('fleet.agentRules.imported', 'Copied {{count}} rules from Claude.', {
              count: imported
            })
      }),
    [call]
  )

  return {
    loading: key !== null && shown === null,
    rules: shown?.rules ?? null,
    error: shown?.error ?? null,
    saving,
    change,
    importClaude
  }
}
