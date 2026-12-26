// Forca fork (FOR-549): a live peek at one working chat, for the task page's Live section and the
// Now view's Working now cards. Reads the chat the way its tab does, without marking it seen.
import { useEffect, useMemo, useRef, useState } from 'react'
import type React from 'react'
import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { translate } from '@/i18n/i18n'
import { useWorktreeRuntimeTarget } from '@/runtime/rpc/targets/use-worktree-runtime-target'
import { useStructuredAgentSessionRead } from '@/components/native-chat/session/structured/read/use-structured-agent-session-read'
import { useStructuredAgentSessionMutate } from '@/components/native-chat/session/structured/writes/use-structured-agent-session-mutate'
import { projectStructuredAgentSessionMessages } from '@/runtime/native-chat/session-read/structured-agent-session-message-projection'
import { useOrchestrationSessionsWorkers } from '@/lib/orchestration-session-workers'
import { sendMessageToAgent } from '@/lib/agent-session/messaging/agent-message-send'
import type { ChatFacts } from '../../../../../../shared/fleet/trackers/chat-facts-types'
import type { SessionRecapRecord } from '../../../../../../shared/fleet/session-recap/session-recap-types'
import type { OrchestrationSessionWorker } from '../../../../../../shared/orchestration-session-workers'
import type { RuntimeClientTarget } from '../../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import { sessionRecapClient } from '../../../session-recap/session-recap-client'
import { openChatUrl } from '../../../forca-url/forca-url-places'
import { chatWorktree } from '../../sidebar/answer-decision'
import { fleetTrackersClient } from '../../fleet-trackers-client'
import { loadChatFacts } from '../pages/task/task-page-rpc'
import { tailLines } from './live-tail'
import { TaskLivePeekView, type LiveFiles, type LiveWorker } from './TaskLivePeekView'

const LOCAL: RuntimeClientTarget = { kind: 'local' }
/** The recap's "now" line changes as the chat works. */
const RECAP_POLL_MS = 15_000
const WORKERS_SHOWN = 5
const PATHS_SHOWN = 3

function liveWorker(worker: OrchestrationSessionWorker): LiveWorker {
  return {
    id: worker.dispatchId,
    title: worker.title,
    agent: worker.agent,
    state: worker.pendingQuestion
      ? 'waiting'
      : worker.state === 'working'
        ? 'working'
        : worker.state === 'failed'
          ? 'failed'
          : 'done'
  }
}

function liveFiles(recap: SessionRecapRecord | null): LiveFiles | null {
  const facts = recap?.facts
  if (!facts?.files.length) {
    return null
  }
  return {
    count: facts.files.length,
    added: facts.added,
    removed: facts.removed,
    paths: facts.files
      .slice(-PATHS_SHOWN)
      .toReversed()
      .map((file) => file.path.split('/').at(-1) ?? file.path)
  }
}

function useRecap(target: RuntimeClientTarget, sessionId: string): SessionRecapRecord | null {
  const [recap, setRecap] = useState<SessionRecapRecord | null>(null)
  useEffect(() => {
    let live = true
    const client = sessionRecapClient(target)
    const load = () =>
      client
        .get(sessionId)
        .then((next) => live && setRecap(next))
        .catch(() => undefined)
    void load()
    const timer = window.setInterval(() => void load(), RECAP_POLL_MS)
    return () => {
      live = false
      window.clearInterval(timer)
    }
  }, [sessionId, target])
  return recap
}

/** The chat's name and agent, when the caller did not pass them. */
function useFacts(
  target: RuntimeClientTarget,
  sessionId: string,
  given: ChatFacts | undefined
): ChatFacts | null {
  const [loaded, setLoaded] = useState<ChatFacts | null>(null)
  useEffect(() => {
    if (given) {
      return
    }
    let live = true
    loadChatFacts(fleetTrackersClient(target), [sessionId])
      .then((facts) => live && setLoaded(facts[0] ?? null))
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [given, sessionId, target])
  return given ?? loaded
}

export function TaskLivePeek({
  sessionId,
  worktreeId,
  compact = false,
  facts
}: {
  sessionId: string
  /** The workspace showing the peek; the chat's own workspace is used when it is open. */
  worktreeId: string
  compact?: boolean
  /** The chat's facts when the caller has them; else they are loaded. */
  facts?: ChatFacts
}): React.JSX.Element {
  const target = useWorktreeRuntimeTarget(worktreeId) ?? LOCAL
  const read = useStructuredAgentSessionRead({
    sessionId,
    target,
    isVisible: true,
    // A glance from Tasks leaves the chat unread.
    isViewed: false,
    showsReplyText: true
  })
  const stateRef = useRef(read.state)
  useEffect(() => {
    stateRef.current = read.state
  }, [read.state])
  const { mutate } = useStructuredAgentSessionMutate({ sessionId, target, stateRef })
  const [stopping, setStopping] = useState(false)
  const recap = useRecap(target, sessionId)
  const chat = useFacts(target, sessionId, facts)
  const sessionIds = useMemo(() => [sessionId], [sessionId])
  const workers = useOrchestrationSessionsWorkers(target, sessionIds, { visible: true })
  const tail = useMemo(
    () =>
      tailLines(
        projectStructuredAgentSessionMessages(read.state.items, [], read.state.submissions)
      ),
    [read.state.items, read.state.submissions]
  )

  const send = async (prompt: string): Promise<boolean> => {
    const result = await sendMessageToAgent({
      worktreeId: chatWorktree(useAppStore.getState(), sessionId) ?? worktreeId,
      target: { kind: 'structured-session', sessionId },
      prompt
    }).catch(() => null)
    const sent = result?.status === 'sent' || result?.status === 'unconfirmed'
    if (!sent) {
      toast.error(translate('fleet.live.notSent', 'The chat could not take a message now.'))
    }
    return sent
  }

  const stop = () => {
    setStopping(true)
    void mutate('agentSession.cancel', 'agentSession.cancel', {}).then(
      () => setStopping(false),
      () => setStopping(false)
    )
  }

  return (
    <TaskLivePeekView
      compact={compact}
      stopping={stopping}
      data={{
        title: chat?.title ?? null,
        agent: chat?.agent ?? null,
        now: recap?.facts?.now ?? recap?.summary?.now ?? chat?.recapLine ?? null,
        files: liveFiles(recap),
        workers: (workers.get(sessionId) ?? []).slice(-WORKERS_SHOWN).map(liveWorker),
        tail,
        loading: read.state.status === 'loading' || read.state.status === 'idle',
        waitingFor: chat?.state === 'waiting' ? chat.waitingFor : null
      }}
      onSend={send}
      onOpen={() => void openChatUrl(sessionId, null)}
      onStop={stop}
    />
  )
}
