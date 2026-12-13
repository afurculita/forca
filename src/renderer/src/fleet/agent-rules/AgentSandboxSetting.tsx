// Forca fork: Settings > Agents > "Sandbox agents (macOS)" (fleet/plans/agent-rules-sandbox.md, phase 2).
import { useEffect, useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { SearchableSetting } from '@/components/settings/section-layout/SearchableSetting'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { runtimeTargetForOwnerEnvironment } from '@/runtime/rpc/targets/runtime-client-target'
import { extractIpcErrorMessage } from '@/runtime/errors/ipc-error'

type SandboxState = { enabled: boolean; supported: boolean }

const TIMEOUT_MS = 15_000

export function AgentSandboxSetting({
  environmentId
}: {
  /** The host the agents run on: a server's environment id, or null for this app. */
  environmentId: string | null
}): React.JSX.Element | null {
  const t = useTranslate()
  const [state, setState] = useState<SandboxState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let current = true
    const target = runtimeTargetForOwnerEnvironment(environmentId)
    void callRuntimeRpc<SandboxState>(target, 'agentRules.sandbox', {}, { timeoutMs: TIMEOUT_MS })
      .then((read) => current && setState(read))
      .catch(() => current && setState(null))
    return () => {
      current = false
    }
  }, [environmentId])

  if (!state?.supported) {
    return null
  }
  const title = t('fleet.agentSandbox.title', 'Sandbox agents (macOS, beta)')
  const description = t(
    'fleet.agentSandbox.description',
    'Chat and terminal agents can write only to their worktree, its git folder, temp folders and their own settings, and can’t read ~/.ssh, ~/.aws or browser data. Codex keeps its own sandbox. Applies to agents started after you change it.'
  )
  const change = (enabled: boolean): void => {
    setSaving(true)
    setError(null)
    void callRuntimeRpc<SandboxState>(
      runtimeTargetForOwnerEnvironment(environmentId),
      'agentRules.setSandbox',
      { enabled },
      { timeoutMs: TIMEOUT_MS }
    )
      .then(setState)
      .catch((cause: unknown) =>
        setError(
          extractIpcErrorMessage(
            cause,
            t('fleet.agentSandbox.saveFailed', 'Could not change the sandbox.')
          )
        )
      )
      .finally(() => setSaving(false))
  }
  return (
    <SearchableSetting
      title={title}
      description={description}
      className="flex items-start justify-between gap-4 py-3"
    >
      <div className="min-w-0 shrink space-y-0.5">
        <Label>{title}</Label>
        <p className="text-xs text-muted-foreground">{description}</p>
        {error ? <p className="text-xs text-destructive">{error}</p> : null}
      </div>
      <Switch
        checked={state.enabled}
        disabled={saving}
        aria-label={title}
        onCheckedChange={change}
      />
    </SearchableSetting>
  )
}
