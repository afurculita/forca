// Tells a running chat what changed in the shared memory since it last read it, on its next turn.
// Each chat's view is the lines it was given at launch plus every notice and its own saves since.
import {
  applyBotMemoryChange,
  type BotMemoryChange,
  botMemoryChange,
  isEmptyBotMemoryChange
} from '../../shared/bot-memory-lines'
import { untrustedContent } from '../../shared/quoted-text-fence'
import type { StructuredAgentSessionTurnContextPlan } from '../native-chat/agent-session-wire/structured-agent-session-turn-context'
import type { AgentMemoryShown } from './agent-memory-service'

/** sessionId → scope key → the lines that chat knows. In memory: a restart re-reads at launch. */
const given = new Map<string, Map<string, string>>()

export function rememberAgentMemoryGiven(
  sessionId: string,
  shown: readonly AgentMemoryShown[]
): void {
  given.delete(sessionId)
  given.set(sessionId, new Map(shown.map((scope) => [scope.scope, scope.lines.join('\n')])))
  // Chats that closed long ago fall off the front.
  for (const oldest of given.keys()) {
    if (given.size <= 500) {
      break
    }
    given.delete(oldest)
  }
}

/** A chat's own save: it knows that change already, so no notice repeats it. */
export function heardOwnAgentMemoryChange(
  sessionId: string,
  scopeKey: string,
  change: BotMemoryChange
): void {
  const known = given.get(sessionId)
  if (known) {
    known.set(scopeKey, applyBotMemoryChange(known.get(scopeKey) ?? '', change))
  }
}

function changeLines(change: BotMemoryChange): string {
  return [
    ...change.added.map(({ line }) => `Added: ${line.replace(/^\s*[-*]\s+/, '')}`),
    ...change.removed.map(({ line }) => `Removed: ${line.replace(/^\s*[-*]\s+/, '')}`)
  ].join('\n')
}

/** The notice for a chat's next turn, from what the memory says now; null when nothing changed
 *  or Orca never gave this chat the memory. */
export function agentMemoryTurnNotice(
  sessionId: string,
  now: readonly AgentMemoryShown[]
): StructuredAgentSessionTurnContextPlan | null {
  const known = given.get(sessionId)
  if (!known) {
    return null
  }
  const next = new Map(known)
  const sections: string[] = []
  for (const scope of now) {
    const text = scope.lines.join('\n')
    next.set(scope.scope, text)
    const change = botMemoryChange(known.get(scope.scope) ?? '', text)
    if (!isEmptyBotMemoryChange(change)) {
      sections.push(untrustedContent(`shared memory changes, ${scope.label}`, changeLines(change)))
    }
  }
  if (sections.length === 0) {
    return null
  }
  const intro =
    '## Shared memory changed\n\nAnother agent or the person changed the shared memory since you last read it. Where these notes differ from the ones you were given, these are newer.'
  return {
    text: [intro, ...sections].join('\n\n'),
    given: () => {
      given.set(sessionId, next)
    }
  }
}

/** For tests. */
export function forgetAgentMemoryGiven(): void {
  given.clear()
}
