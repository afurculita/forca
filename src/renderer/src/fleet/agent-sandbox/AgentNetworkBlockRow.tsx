// Forca fork: a site the sandbox's website filter blocked, with "Allow this site"
// (fleet/plans/agent-rules-sandbox.md, phase 2, step 5).
import { useState } from 'react'
import { Globe, Loader2 } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { runtimeTargetForOwnerEnvironment } from '@/runtime/rpc/targets/runtime-client-target'
import { extractIpcErrorMessage } from '@/runtime/errors/ipc-error'
import { NativeChatActionButton } from '@/components/native-chat/composer/controls/NativeChatActionButton'
import { NativeChatEventRow } from '@/components/native-chat/messages/events/NativeChatEventRow'
import { sessionIdOfDenialRow } from '../../../../shared/fleet/agent-sandbox/seatbelt-denials'
import { allowableHostOfBlockText } from '../../../../shared/fleet/agent-sandbox/agent-network-blocks'

type AllowState = 'idle' | 'running' | 'done'

export function AgentNetworkBlockRow({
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
  const host = allowableHostOfBlockText(text)
  const [state, setState] = useState<AllowState>('idle')
  const [error, setError] = useState<string | null>(null)

  const allow = (): void => {
    if (!sessionId || !host) {
      return
    }
    setState('running')
    setError(null)
    // The filter runs only on this Mac, so the site goes to this app's own runtime.
    void callRuntimeRpc<{ ok: true }>(
      runtimeTargetForOwnerEnvironment(null),
      'agentRules.allowSite',
      { sessionId, host },
      { timeoutMs: 15_000 }
    ).then(
      () => setState('done'),
      (cause: unknown) => {
        setState('idle')
        setError(
          extractIpcErrorMessage(
            cause,
            t('fleet.agentNetwork.allowFailed', 'Could not allow this site.')
          )
        )
      }
    )
  }

  return (
    <div className="space-y-1">
      <NativeChatEventRow
        icon={<Globe aria-hidden className="size-3.5 text-chat-warning" />}
        timestamp={timestamp}
        label={text}
      >
        {text}
      </NativeChatEventRow>
      {sessionId && host && state !== 'done' ? (
        <div className="flex flex-wrap items-center gap-2 pl-6">
          <NativeChatActionButton disabled={state === 'running'} onClick={allow}>
            {state === 'running' ? <Loader2 className="animate-spin" /> : null}
            {t('fleet.agentNetwork.allowSite', 'Allow this site')}
          </NativeChatActionButton>
          {error ? <span className="text-xs text-destructive">{error}</span> : null}
        </div>
      ) : null}
    </div>
  )
}
