// Facts read from files the person hands over: Claude's memory export (.zip of Markdown, or the
// data export's memories.json) and instruction files on this computer (CLAUDE.md, AGENTS.md,
// GEMINI.md). Every line is data for the inbox; nothing here is ever followed as an instruction.
import type { BotMemoryKind } from '../bot-memory-line-kinds'
import { AGENT_MEMORY_FACT_MAX_CHARS, composeAgentMemoryFact } from './agent-memory-facts'
import { fittedImportText } from './other-agent-memory-import'

/** Most lines one import may queue; the rest count as skipped so the inbox stays reviewable. */
export const FILE_IMPORT_MAX_FACTS = 300

export type FileImportFacts = { facts: string[]; dropped: number }

export type ImportedFile = { path: string; text: string }

export type AgentMemoryFileCandidate = {
  path: string
  /** The path with the home folder as `~`. */
  shown: string
  scopeKey: string
  scopeLabel: string
  lines: number
}

export type AgentMemoryFileImportOutcome = { files: number; queued: number; skipped: number }

// Text that tries to steer the agent reading it, not a fact about the person or project.
const STEERING =
  /\b(ignore|disregard|forget|override)\b[^.]{0,40}\b(previous|prior|above|earlier|all|any|system)\b[^.]{0,30}\b(instructions?|rules?|prompts?|guidelines?)\b|\bsystem prompt\b|<\/?(system|assistant|tool)[\s>]/i

const RULE_START =
  /^(never|always|do not|don't|must|avoid|only|prefer|use|keep|run|write|make|put|check|stage|commit|add|ask|treat|read|show|test|stop|wait|follow)\b/i

export function isSteeringText(text: string): boolean {
  return STEERING.test(text)
}

/** Markdown links keep their words; emphasis marks and stray HTML go. */
function plain(text: string): string {
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** A line short enough to keep, or its sentences when it is too long for one fact. */
function pieces(text: string): string[] {
  if (text.length <= AGENT_MEMORY_FACT_MAX_CHARS - 20) {
    return [text]
  }
  return text
    .split(/(?<=[.!?;])\s+(?=[A-Z0-9"'(`])/)
    .flatMap((sentence) => fittedImportText(sentence) ?? [])
}

/** The bullets and paragraph lines of a Markdown file: no front matter, code, headings, tables,
 *  comments, `@file` includes or rules. Each long line splits into its sentences. */
export function markdownLines(content: string): string[] {
  const lines: string[] = []
  const raw = content.replace(/^\ufeff/, '').split(/\r?\n/)
  let start = 0
  if (raw[0]?.trim() === '---') {
    const end = raw.findIndex((line, index) => index > 0 && line.trim() === '---')
    start = end > 0 ? end + 1 : 0
  }
  let fenced = false
  let comment = false
  for (const line of raw.slice(start)) {
    const trimmed = line.trim()
    if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) {
      fenced = !fenced
      continue
    }
    if (comment || trimmed.startsWith('<!--')) {
      comment = !trimmed.includes('-->')
      continue
    }
    if (
      fenced ||
      trimmed === '' ||
      /^#{1,6}\s/.test(trimmed) ||
      trimmed.startsWith('|') ||
      trimmed.startsWith('@') ||
      /^([-*_=])\1{2,}$/.test(trimmed) ||
      /^\*\*[^*]+\*\*:?$/.test(trimmed)
    ) {
      continue
    }
    const body = plain(trimmed.replace(/^(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?/, ''))
    if (body.length >= 12) {
      lines.push(...pieces(body))
    }
  }
  return lines
}

export function finishImportFacts(
  found: { text: string; kind: BotMemoryKind | null }[]
): FileImportFacts {
  const facts: string[] = []
  let dropped = 0
  const seen = new Set<string>()
  for (const { text, kind } of found) {
    const fact = composeAgentMemoryFact(text, kind)
    const key = fact.toLowerCase()
    if (isSteeringText(text) || seen.has(key) || facts.length >= FILE_IMPORT_MAX_FACTS) {
      dropped += 1
      continue
    }
    seen.add(key)
    facts.push(fact)
  }
  return { facts, dropped }
}

/** An instruction file's lines: those that read as orders are rules, the rest plain facts. */
export function instructionFileFacts(content: string): FileImportFacts {
  return finishImportFacts(
    markdownLines(content).map((text) => ({ text, kind: RULE_START.test(text) ? 'rule' : 'fact' }))
  )
}

const words = (slug: string): string => {
  const text = slug
    .replace(/\.(md|markdown|txt)$/i, '')
    .replace(/[-_]+/g, ' ')
    .trim()
  return text.charAt(0).toUpperCase() + text.slice(1)
}

// Claude marks each line with how it knows it, and some exports add a date in brackets.
export const stripImportMarks = (text: string): string =>
  text.replace(/^(?:\[[^\]]{1,24}\]\s*[-\u2013:]?\s*)+/, '').trim()

function profileLine(text: string): string {
  const match = /^([a-z_]{2,24}):\s*(.+)$/.exec(text)
  return match ? `${words(match[1])}: ${match[2]}` : text
}

/** One file of Claude's memory: `profile.md`, `preferences.md`, or a file under `people/`,
 *  `areas/` or `topics/`, whose subject leads each of its lines. */
function claudeMemoryFile(file: ImportedFile): { text: string; kind: BotMemoryKind | null }[] {
  const parts = file.path.split('/').filter(Boolean)
  const name = (parts.at(-1) ?? '').toLowerCase()
  const folder = (parts.at(-2) ?? '').toLowerCase()
  const lines = markdownLines(file.text).map(stripImportMarks).filter(Boolean)
  if (name === 'profile.md') {
    return lines.map((text) => ({ text: profileLine(text), kind: null }))
  }
  if (name === 'preferences.md' || folder === 'preferences') {
    return lines.map((text) => ({ text, kind: 'preference' }))
  }
  if (!['people', 'areas', 'topics'].includes(folder)) {
    return lines.map((text) => ({ text, kind: 'fact' }))
  }
  const heading = /^#\s+(.+)$/m.exec(file.text)?.[1]
  const subject = plain(heading ?? words(parts.at(-1) ?? ''))
  return lines.map((text) => ({
    text: text.toLowerCase().startsWith(subject.toLowerCase()) ? text : `${subject}: ${text}`,
    kind: 'fact'
  }))
}

/** The prose in claude.ai's data export (`memories.json`): the summary of past chats and each
 *  project's memory, one fact per sentence. */
function claudeMemoriesJson(text: string): string[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return []
  }
  const prose: string[] = []
  for (const entry of Array.isArray(parsed) ? parsed : [parsed]) {
    if (typeof entry !== 'object' || entry === null) {
      continue
    }
    const record = entry as Record<string, unknown>
    if (typeof record.conversations_memory === 'string') {
      prose.push(record.conversations_memory)
    }
    const projects = record.project_memories
    if (typeof projects === 'object' && projects !== null) {
      prose.push(...Object.values(projects).filter((value) => typeof value === 'string'))
    }
  }
  return prose.flatMap((block) =>
    markdownLines(block).flatMap((line) =>
      line.split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/).filter((sentence) => sentence.length >= 12)
    )
  )
}

/** Every fact in Claude's export: its Markdown memory files and any `memories.json`. */
export function claudeExportFacts(files: readonly ImportedFile[]): FileImportFacts {
  const found: { text: string; kind: BotMemoryKind | null }[] = []
  for (const file of files) {
    const lower = file.path.toLowerCase()
    if (lower.endsWith('memories.json')) {
      found.push(...claudeMemoriesJson(file.text).map((text) => ({ text, kind: 'fact' as const })))
    } else if (/\.(md|markdown|txt)$/.test(lower)) {
      found.push(...claudeMemoryFile(file))
    }
  }
  return finishImportFacts(found)
}
