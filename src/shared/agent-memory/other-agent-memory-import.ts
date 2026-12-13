// Other agents' own memories, read as facts for the inbox: Codex's `memories/MEMORY.md`, the
// "Added Memories" section Gemini and Qwen keep in their GEMINI.md / QWEN.md, and the Remember
// plugin's `core-memories.md`. Each parser only reads text; the caller finds the files and repos.
import type { BotMemoryKind } from '../bot-memory-line-kinds'
import {
  AGENT_MEMORY_FACT_MAX_CHARS,
  type AgentMemoryScopeName,
  composeAgentMemoryFact
} from './agent-memory-facts'

export type OtherAgentMemoryFact = {
  scope: AgentMemoryScopeName
  /** For project facts: the folder the memory names, to match against Orca's repos. */
  cwd: string | null
  fact: string
}

/** A long note cut at its last sentence end that fits; null when no sentence fits. */
export function fittedImportText(text: string): string | null {
  const line = text.replace(/\s+/g, ' ').trim()
  if (line.length <= AGENT_MEMORY_FACT_MAX_CHARS - 20) {
    return line || null
  }
  const head = line.slice(0, AGENT_MEMORY_FACT_MAX_CHARS - 20)
  const end = Math.max(head.lastIndexOf('. '), head.lastIndexOf('; '))
  return end > 40 ? head.slice(0, end + 1) : null
}

function fact(
  scope: AgentMemoryScopeName,
  cwd: string | null,
  text: string,
  kind: BotMemoryKind
): OtherAgentMemoryFact | null {
  const fitted = fittedImportText(text)
  return fitted ? { scope, cwd, fact: composeAgentMemoryFact(fitted, kind) } : null
}

function bullet(raw: string): string | null {
  const match = /^\s*[-*]\s+(.+)$/.exec(raw)
  return match ? match[1].trim() : null
}

// Codex's sections, by heading: who they are about and what kind of line each bullet is.
const CODEX_SECTIONS: Record<string, { scope: AgentMemoryScopeName; kind: BotMemoryKind }> = {
  'user preferences': { scope: 'you', kind: 'preference' },
  'reusable knowledge': { scope: 'project', kind: 'fact' },
  'failures and how to do differently': { scope: 'project', kind: 'lesson' }
}

/** Codex's `MEMORY.md`: task groups, each naming its folder (`applies_to: cwd=…`), with bullet
 *  sections for preferences, knowledge and failures. Task references like `[Task 2]` drop. */
export function codexMemoryFacts(content: string): OtherAgentMemoryFact[] {
  const facts: OtherAgentMemoryFact[] = []
  let cwd: string | null = null
  let section: (typeof CODEX_SECTIONS)[string] | null = null
  for (const raw of content.split(/\r?\n/)) {
    if (raw.startsWith('# ')) {
      cwd = null
      section = null
      continue
    }
    const applies = /^applies_to:\s*cwd=([^;]+)/.exec(raw)
    if (applies) {
      cwd = applies[1].trim()
      continue
    }
    const heading = /^#{2,}\s+(.+)$/.exec(raw)
    if (heading) {
      section = CODEX_SECTIONS[heading[1].trim().toLowerCase()] ?? null
      continue
    }
    const text = section ? bullet(raw) : null
    const found =
      text && section
        ? fact(
            section.scope,
            cwd,
            text.replace(/\s*\[Task \d+(?:,\s*Task \d+)*\]\s*$/i, ''),
            section.kind
          )
        : null
    if (found && (found.scope === 'you' || cwd)) {
      facts.push(found)
    }
  }
  return facts
}

/** The bullets under `## Gemini Added Memories` (or Qwen's), which their save_memory tool writes. */
export function addedMemoriesFacts(content: string): OtherAgentMemoryFact[] {
  const facts: OtherAgentMemoryFact[] = []
  let inside = false
  for (const raw of content.split(/\r?\n/)) {
    const heading = /^#{1,6}\s+(.+)$/.exec(raw)
    if (heading) {
      inside = /\badded memories\b/i.test(heading[1])
      continue
    }
    const text = inside ? bullet(raw) : null
    const found = text ? fact('you', null, text, 'fact') : null
    if (found) {
      facts.push(found)
    }
  }
  return facts
}

/** The Remember plugin's `core-memories.md` in a repo: each bullet or paragraph is a project fact. */
export function rememberCoreFacts(content: string, cwd: string): OtherAgentMemoryFact[] {
  const facts: OtherAgentMemoryFact[] = []
  let fenced = false
  for (const raw of content.split(/\r?\n/)) {
    if (raw.trim().startsWith('```')) {
      fenced = !fenced
      continue
    }
    const line = raw.trim()
    if (fenced || line === '' || line.startsWith('#') || line.startsWith('<!--')) {
      continue
    }
    const found = fact('project', cwd, bullet(raw) ?? line, 'fact')
    if (found) {
      facts.push(found)
    }
  }
  return facts
}
