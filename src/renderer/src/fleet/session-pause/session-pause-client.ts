// Forca fork: the chat's pause state, read and changed through `fleetSessionPause.*` on its host
// (fleet/plans/pause-session.md). One small store per window, so the sidebar row sees what the chat sees.
import { useSyncExternalStore } from 'react'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type { RpcMethodName } from '../../../../shared/rpc-contract/rpc-params-catalog.generated'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type {
  SessionPauseLevel,
  SessionPauseState
} from '../../../../shared/fleet/session-pause/session-pause-types'

const QUICK = { timeoutMs: 15_000 }
const states = new Map<string, SessionPauseState | null>()
const targets = new Map<string, RuntimeClientTarget>()
const listeners = new Set<() => void>()

function call<T>(target: RuntimeClientTarget, method: string, params: unknown): Promise<T> {
  return callRuntimeRpc<T>(target, `fleetSessionPause.${method}` as RpcMethodName, params, QUICK)
}

function store(sessionId: string, pause: SessionPauseState | null): void {
  if ((states.get(sessionId) ?? null) === pause) {
    return
  }
  states.set(sessionId, pause)
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useSessionPause(sessionId: string | null): SessionPauseState | null {
  return useSyncExternalStore(subscribe, () => (sessionId ? (states.get(sessionId) ?? null) : null))
}

export async function refreshSessionPause(
  target: RuntimeClientTarget,
  sessionId: string
): Promise<void> {
  targets.set(sessionId, target)
  const { pause } = await call<{ pause: SessionPauseState | null }>(target, 'get', { sessionId })
  store(sessionId, pause)
}

export async function pauseChat(
  target: RuntimeClientTarget,
  sessionId: string,
  level: SessionPauseLevel
): Promise<SessionPauseState> {
  const { pause } = await call<{ pause: SessionPauseState }>(target, 'pause', { sessionId, level })
  store(sessionId, pause)
  return pause
}

export async function resumeChat(target: RuntimeClientTarget, sessionId: string): Promise<void> {
  await call<{ resumed: boolean }>(target, 'resume', { sessionId })
  store(sessionId, null)
}

/** A message sent into a paused chat resumes it: the founder wants it to go on. */
export function resumePausedChatOnSend(sessionId: string): void {
  const target = targets.get(sessionId)
  if (target && states.get(sessionId)) {
    void resumeChat(target, sessionId).catch(() => refreshSessionPause(target, sessionId))
  }
}
