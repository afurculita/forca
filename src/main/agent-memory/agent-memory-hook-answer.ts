// What Claude in an Orca terminal hears from its hooks: the shared memory when a session starts
// (start, resume, /clear, compaction), and what changed since, ahead of each prompt.
import {
  CLAUDE_MEMORY_PROMPT_DECISION,
  CLAUDE_MEMORY_START_DECISION
} from './agent-memory-hook-decisions'
import { parseAgentHookJson } from '../../shared/agent-hook-listener/request-body'
import { agentMemoryInstructions } from './agent-memory-instructions'
import { agentMemoryEnabled, agentMemoryRouted, agentMemoryScopes } from './agent-memory-runtime'
import { registeredAgentMemoryStore } from './agent-memory-store-registry'
import type { AgentMemoryShown } from './agent-memory-service'
import { agentMemoryTurnNotice, rememberAgentMemoryGiven } from './agent-memory-turn-notice'

export const CLAUDE_MEMORY_DECISIONS: ReadonlySet<unknown> = new Set([
  CLAUDE_MEMORY_START_DECISION,
  CLAUDE_MEMORY_PROMPT_DECISION
])

/** Claude saves hook context past about 10,000 characters to a file; stay under it. */
const CONTEXT_CHARS = 9_500

/** Drops the last lines of the longest scope until the text fits, counting what was left out. */
function fitted(shown: readonly AgentMemoryShown[]): string {
  const scopes: AgentMemoryShown[] = shown.map((scope) => ({ ...scope, lines: [...scope.lines] }))
  let text = agentMemoryInstructions(scopes, 'terminal')
  while (text.length > CONTEXT_CHARS) {
    const longest = scopes.reduce((a, b) => (b.lines.length > a.lines.length ? b : a))
    if (longest.lines.length === 0) {
      break
    }
    longest.lines.pop()
    longest.omitted += 1
    text = agentMemoryInstructions(scopes, 'terminal')
  }
  return text
}

function readString(hook: unknown, key: string): string | null {
  if (typeof hook !== 'object' || hook === null || !(key in hook)) {
    return null
  }
  const value: unknown = Reflect.get(hook, key)
  return typeof value === 'string' && value !== '' ? value : null
}

/** Claude's own hook input, which the post carries as `payload` (an object, or its JSON). */
function claudeHookInput(body: unknown): unknown {
  const payload: unknown =
    typeof body === 'object' && body !== null ? Reflect.get(body, 'payload') : null
  if (typeof payload !== 'string') {
    return payload
  }
  try {
    return parseAgentHookJson(payload)
  } catch {
    return null
  }
}

/** The hook's JSON answer, or null to say nothing (setting off, no session, nothing new). */
export async function claudeMemoryHookAnswer(
  body: unknown,
  // Status may decline a post (a repeat, a pane it can't place); memory still answers it.
  accepted: { worktreeId?: string; hookEventName?: string } | null
): Promise<string | null> {
  const store = registeredAgentMemoryStore()
  const hook = claudeHookInput(body)
  const event = accepted?.hookEventName ?? readString(hook, 'hook_event_name')
  const sessionId = readString(hook, 'session_id')
  if (!store || !agentMemoryEnabled(store) || !sessionId) {
    return null
  }
  if (event !== 'SessionStart' && event !== 'UserPromptSubmit') {
    return null
  }
  const key = `claude-terminal:${sessionId}`
  const scopes = agentMemoryScopes(store.getRepos(), {
    workspaceId: accepted?.worktreeId ?? readString(body, 'worktreeId'),
    path: readString(hook, 'cwd')
  })
  const shown = await agentMemoryRouted().show(scopes)
  let context: string | null = null
  if (event === 'SessionStart') {
    rememberAgentMemoryGiven(key, shown)
    context = fitted(shown)
  } else {
    // No turn receipt reaches a hook, so once answered counts as heard.
    const plan = agentMemoryTurnNotice(key, shown)
    plan?.given({ instructionsRecorded: false })
    context = plan ? plan.text.slice(0, CONTEXT_CHARS) : null
  }
  return context
    ? JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext: context } })
    : null
}
