// Forca fork: a sandbox denial in the chat, with "Run outside the sandbox once"
// (fleet/plans/agent-rules-sandbox.md, phase 2).
import { useState } from 'react'
import { Loader2, ShieldAlert } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { runtimeTargetForOwnerEnvironment } from '@/runtime/rpc/targets/runtime-client-target'
import { extractIpcErrorMessage } from '@/runtime/errors/ipc-error'
import { NativeChatActionButton } from '@/components/native-chat/composer/controls/NativeChatActionButton'
import { NativeChatEventRow } from '@/components/native-chat/messages/events/NativeChatEventRow'
import { sessionIdOfDenialRow } from '../../../../shared/fleet/agent-sandbox/seatbelt-denials'

type PassState = 'idle' | 'running' | 'done'

export function AgentSandboxDenialRow({
  text,
  messageId,
  timestamp
}: {
  text: string
  messageId?: string
  timestamp?: number | null
}): React.JSX.Element {
  const t = useTranslate()
  const sessionId = sessionIdOfDenialRow(messageId)
  const [state, setState] = useState<PassState>('idle')
  const [error, setError] = useState<string | null>(null)

  const runOutside = (): void => {
    if (!sessionId) {
      return
    }
    setState('running')
    setError(null)
    // The sandbox exists only on this Mac, so the pass goes to this app's own runtime.
    void callRuntimeRpc<{ ok: true }>(
      runtimeTargetForOwnerEnvironment(null),
      'agentRules.sandboxPass',
      { sessionId },
      { timeoutMs: 15_000 }
    ).then(
      () => setState('done'),
      (cause: unknown) => {
        setState('idle')
        setError(
          extractIpcErrorMessage(
            cause,
            t('fleet.agentSandbox.passFailed', 'Could not turn the sandbox off for this chat.')
          )
        )
      }
    )
  }

  return (
    <div className="space-y-1">
      <NativeChatEventRow
        icon={<ShieldAlert aria-hidden className="size-3.5 text-chat-warning" />}
        timestamp={timestamp}
        label={text}
      >
        {text}
      </NativeChatEventRow>
      {sessionId && state !== 'done' ? (
        <div className="flex flex-wrap items-center gap-2 pl-6">
          <NativeChatActionButton disabled={state === 'running'} onClick={runOutside}>
            {state === 'running' ? <Loader2 className="animate-spin" /> : null}
            {t('fleet.agentSandbox.runOutsideOnce', 'Run outside the sandbox once')}
          </NativeChatActionButton>
          {error ? <span className="text-xs text-destructive">{error}</span> : null}
        </div>
      ) : null}
    </div>
  )
}
