// Claude Code's auto-memory: `<config>/projects/<folder>/memory/`, one file per memory with YAML
// frontmatter (name, description, type) and a MEMORY.md index. Import reads each file's one-line
// description, which Claude writes for recall, so it reads well as one fact.
import type { BotMemoryKind } from '../bot-memory-line-kinds'
import { type AgentMemoryScopeName, composeAgentMemoryFact } from './agent-memory-facts'

export type ImportedAgentMemoryFact = {
  scope: AgentMemoryScopeName
  fact: string
}

// Claude keeps every memory under one project, so only `user` facts (about the person) go to You;
// its feedback is mostly about that project's code and tools.
const TYPE_KINDS: Record<string, { scope: AgentMemoryScopeName; kind: BotMemoryKind }> = {
  user: { scope: 'you', kind: 'fact' },
  feedback: { scope: 'project', kind: 'rule' },
  project: { scope: 'project', kind: 'fact' },
  reference: { scope: 'project', kind: 'fact' }
}

/** The folder name Claude Code gives a project: its path with every other character as `-`. */
export function claudeProjectFolderName(projectPath: string): string {
  return projectPath.replace(/[^a-zA-Z0-9]/g, '-')
}

/** One memory file as a fact for the inbox; null for the index or a file with nothing to say. */
export function claudeAutoMemoryFact(
  fileName: string,
  content: string
): ImportedAgentMemoryFact | null {
  if (fileName === 'MEMORY.md' || !fileName.endsWith('.md')) {
    return null
  }
  const { fields, body } = frontmatter(content)
  const text = fields.get('description') ?? firstProse(body)
  if (!text) {
    return null
  }
  const mapped = TYPE_KINDS[fields.get('type')?.toLowerCase() ?? ''] ?? {
    scope: 'project' as const,
    kind: 'fact' as const
  }
  return { scope: mapped.scope, fact: composeAgentMemoryFact(text, mapped.kind) }
}

function frontmatter(content: string): { fields: Map<string, string>; body: string } {
  const fields = new Map<string, string>()
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(content)
  if (!match) {
    return { fields, body: content }
  }
  for (const raw of match[1].split(/\r?\n/)) {
    const field = /^\s*([A-Za-z_]+)\s*:\s*(.*)$/.exec(raw)
    const value = field ? unquote(field[2].trim()) : ''
    if (field && value) {
      fields.set(field[1].toLowerCase(), value)
    }
  }
  return { fields, body: content.slice(match[0].length) }
}

/** A YAML scalar without its quotes; a double-quoted one also loses its `\"` and `\\` escapes. */
function unquote(value: string): string {
  const quoted = /^(['"])(.*)\1$/.exec(value)
  if (!quoted) {
    return value
  }
  return quoted[1] === '"' ? quoted[2].replace(/\\(["\\])/g, '$1') : quoted[2]
}

function firstProse(body: string): string | null {
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.replace(/^[-*]\s+/, '').trim()
    if (line !== '' && !line.startsWith('#') && !line.startsWith('```')) {
      return line
    }
  }
  return null
}
