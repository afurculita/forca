// Forca fork: a project's "Decided" memory notes, each linked to the chat that saved it and to that
// chat's task (fleet/plans/tasks-redesign.md, data change 5). The memory history already names the
// chat (`sessionId`) of every change `orca memory add` makes from one; older notes are matched by
// the chat title in their " · from: " source.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Repo } from '../../../../shared/repository/repo-types'
import { parseBotMemoryFacts } from '../../../../shared/bot-memory-lines'
import { parseAgentMemoryHistory } from '../../../../shared/agent-memory/agent-memory-history-rows'
import { splitAgentMemoryTopic } from '../../../../shared/agent-memory/agent-memory-topics'
import { inlineUntrusted } from '../../../../shared/quoted-text-fence'
import {
  chatTitleOfSource,
  decidedText,
  type MemoryDecision
} from '../../../../shared/fleet/trackers/decision-log-types'
import type { FleetTaskSummary } from '../../../../shared/fleet/trackers/tracker-types'
import { agentMemoryRoot, projectScope } from '../../../agent-memory/agent-memory-scopes'
import { agentMemoryFile } from '../../../agent-memory/agent-memory-history'
import { getStructuredAgentSessionHost } from '../../../native-chat/agent-session-wire/host/structured-agent-session-registry'
import { localProjects } from '../overview/fleet-overview'

/** The source's title is cut like this when the line is written (agent-memory-caller.ts). */
const SOURCE_TITLE_CHARS = 60

const readText = (path: string) => readFile(path, 'utf8').catch(() => '')

const factKey = (text: string) =>
  splitAgentMemoryTopic(text).text.replace(/\s+/g, ' ').trim().toLowerCase()

function chatTitle(sessionId: string): string | null {
  try {
    return (
      getStructuredAgentSessionHost()?.deps.store.getRecord(sessionId)?.conversationName ?? null
    )
  } catch {
    return null
  }
}

/** Each chat's task: the most recently changed task that lists it. */
function tasksByChat(tasks: readonly FleetTaskSummary[]): Map<string, FleetTaskSummary> {
  const byChat = new Map<string, FleetTaskSummary>()
  const newest = [...tasks].sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
  for (const task of newest) {
    for (const chat of task.planning?.chats ?? []) {
      if (!byChat.has(chat)) {
        byChat.set(chat, task)
      }
    }
  }
  return byChat
}

/** Chat ids by the title a memory source would show for them; a title two chats share is left out. */
function chatsByTitle(chatIds: Iterable<string>): Map<string, string | null> {
  const byTitle = new Map<string, string | null>()
  for (const id of chatIds) {
    const title = chatTitle(id)
    if (title) {
      const shown = inlineUntrusted(title, SOURCE_TITLE_CHARS)
      byTitle.set(shown, byTitle.has(shown) && byTitle.get(shown) !== id ? null : id)
    }
  }
  return byTitle
}

/** Newest first. A project with no memory, or none here, has none. */
export async function memoryDecisions(
  listRepos: () => Repo[],
  projectId: string
): Promise<MemoryDecision[]> {
  const repo = listRepos().find((candidate) => candidate.id === projectId)
  if (!repo) {
    return []
  }
  const root = agentMemoryRoot()
  const scope = projectScope(root, repo)
  const [memory, history, projects] = await Promise.all([
    readText(agentMemoryFile(scope)),
    readText(join(root, 'history.jsonl')),
    localProjects(listRepos, projectId).catch(() => [])
  ])
  const decided = parseBotMemoryFacts(memory).flatMap((fact) => {
    const text = decidedText(splitAgentMemoryTopic(fact.text).text)
    return text ? [{ fact, text }] : []
  })
  if (!decided.length) {
    return []
  }
  // The newest row that added each fact says when and from which chat.
  const saved = new Map<string, { at: string; sessionId: string | null }>()
  for (const row of parseAgentMemoryHistory(history)) {
    if (row.scope !== scope.key) {
      continue
    }
    for (const { line } of row.change.added) {
      for (const fact of parseBotMemoryFacts(line)) {
        saved.set(factKey(fact.text), { at: row.at, sessionId: row.sessionId ?? null })
      }
    }
  }
  const byChat = tasksByChat(projects.flatMap((project) => project.tasks))
  let byTitle: Map<string, string | null> | null = null
  const decisions = decided.map(({ fact, text }): MemoryDecision => {
    const found = saved.get(factKey(fact.text))
    const sourceTitle = chatTitleOfSource(fact.source)
    let sessionId = found?.sessionId ?? null
    if (!sessionId && sourceTitle) {
      byTitle ??= chatsByTitle(byChat.keys())
      sessionId = byTitle.get(sourceTitle) ?? null
    }
    const task = sessionId ? byChat.get(sessionId) : undefined
    return {
      text,
      at: found?.at ?? fact.date,
      sessionId,
      chatTitle: (sessionId ? chatTitle(sessionId) : null) ?? sourceTitle,
      taskKey: task?.key ?? null,
      taskRef: task?.ref ?? null,
      source: fact.source
    }
  })
  return decisions.sort((a, b) => (b.at ?? '').localeCompare(a.at ?? ''))
}
