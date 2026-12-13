// One Claude settings file's permission rules, read from the host that owns it, with one rule
// added or removed per call. Each change answers with the file as it is after the change.
import { useCallback, useEffect, useState } from 'react'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { runtimeTargetForOwnerEnvironment } from '@/runtime/rpc/targets/runtime-client-target'
import { extractIpcErrorMessage } from '@/runtime/errors/ipc-error'
import { translate } from '@/i18n/i18n'
import type {
  ClaudePermissionChangeResult,
  ClaudePermissionList,
  ClaudePermissionRulesRead,
  ClaudePermissionScope
} from '../../../../../../../shared/claude/permission-rules/claude-permission-rules'
import { getClaudePermissionRefusalMessage } from './claude-permission-rules-copy'

const TIMEOUT_MS = 15_000

export type ClaudePermissionRulesSource = {
  /** The host that owns the file: a server's environment id, or null for this app. */
  environmentId: string | null
  scope: ClaudePermissionScope
  /** The project's id on its host; null for the user scope. */
  repo: string | null
}

type LoadState = {
  key: string
  read: ClaudePermissionRulesRead | null
  error: string | null
}

function rpcParams(scope: ClaudePermissionScope, repo: string | null) {
  return repo && scope !== 'user' ? { scope, repo } : { scope }
}

/** `source` null reads nothing (no host, or the host is unavailable). */
export function useClaudePermissionRules(source: ClaudePermissionRulesSource | null) {
  const environmentId = source?.environmentId ?? null
  const scope = source?.scope ?? 'user'
  const repo = source?.repo ?? null
  const key = source ? JSON.stringify([environmentId, scope, repo]) : null
  const [state, setState] = useState<LoadState | null>(null)
  const [saving, setSaving] = useState(false)
  const [reloads, setReloads] = useState(0)

  useEffect(() => {
    if (key === null) {
      return
    }
    let current = true
    void callRuntimeRpc<ClaudePermissionRulesRead>(
      runtimeTargetForOwnerEnvironment(environmentId),
      'claudePermissionRules.read',
      rpcParams(scope, repo),
      { timeoutMs: TIMEOUT_MS }
    ).then(
      (read) => {
        if (current) {
          setState({ key, read, error: null })
        }
      },
      (error: unknown) => {
        if (current) {
          const fallback = translate(
            'settings.agents.claudeRules.loadFailed',
            'Could not read the rules.'
          )
          setState({ key, read: null, error: extractIpcErrorMessage(error, fallback) })
        }
      }
    )
    return () => {
      current = false
    }
  }, [environmentId, key, reloads, repo, scope])

  const shown = state && state.key === key ? state : null

  /** Resolves to null when saved, or to the message to show. */
  const change = useCallback(
    (
      list: ClaudePermissionList,
      action: 'add' | 'remove',
      rule: string
    ): Promise<string | null> => {
      if (key === null) {
        return Promise.resolve(null)
      }
      setSaving(true)
      return callRuntimeRpc<ClaudePermissionChangeResult>(
        runtimeTargetForOwnerEnvironment(environmentId),
        'claudePermissionRules.change',
        { ...rpcParams(scope, repo), list, action, rule },
        { timeoutMs: TIMEOUT_MS }
      )
        .then(
          (result) => {
            const file = result.file
            if (file) {
              setState((prev) =>
                prev && prev.key === key && prev.read
                  ? { ...prev, read: { ...prev.read, file } }
                  : prev
              )
            }
            return result.ok ? null : getClaudePermissionRefusalMessage(result.reason)
          },
          (error: unknown) =>
            extractIpcErrorMessage(
              error,
              translate('settings.agents.claudeRules.saveFailed', 'Could not save the rule.')
            )
        )
        .finally(() => setSaving(false))
    },
    [environmentId, key, repo, scope]
  )

  return {
    loading: key !== null && shown === null,
    read: shown?.read ?? null,
    error: shown?.error ?? null,
    saving,
    change,
    reload: () => setReloads((value) => value + 1)
  }
}
