// Forca fork: tells the composer and the paused bar which chat they belong to, and keeps that
// chat's pause state fresh (it can also change from the phone or the CLI).
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ComponentProps,
  type ReactNode
} from 'react'
import { NativeChatUsageLimitActionsProvider } from '@/components/native-chat/usage/NativeChatUsageLimitActions'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import { refreshSessionPause } from './session-pause-client'

const REFRESH_MS = 10_000

export type SessionPauseChat = { target: RuntimeClientTarget; sessionId: string }

const SessionPauseChatContext = createContext<SessionPauseChat | null>(null)

export function useSessionPauseChat(): SessionPauseChat | null {
  return useContext(SessionPauseChatContext)
}

export function ForcaSessionPauseScope({
  pane,
  children
}: {
  pane: SessionPauseChat
  children: ReactNode
}): React.JSX.Element {
  const { target, sessionId } = pane
  useEffect(() => {
    const refresh = () => void refreshSessionPause(target, sessionId).catch(() => undefined)
    refresh()
    const timer = window.setInterval(refresh, REFRESH_MS)
    return () => window.clearInterval(timer)
  }, [target, sessionId])
  const chat = useMemo(() => ({ target, sessionId }), [target, sessionId])
  return (
    <SessionPauseChatContext.Provider value={chat}>{children}</SessionPauseChatContext.Provider>
  )
}

/** The chat's dock provider, wrapped so the whole dock (composer included) knows its chat. */
export function ForcaPausableUsageLimitActionsProvider(
  props: ComponentProps<typeof NativeChatUsageLimitActionsProvider>
): React.JSX.Element {
  return (
    <ForcaSessionPauseScope pane={props.pane}>
      <NativeChatUsageLimitActionsProvider {...props} />
    </ForcaSessionPauseScope>
  )
}
