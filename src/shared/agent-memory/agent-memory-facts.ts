// Shared agent memory reuses the bot MEMORY.md line format: one dated fact per line, an optional
// kind word ("Rule:", "Prefers:" …) and a " · from: " source Orca adds, never the agent.
import {
  BOT_MEMORY_KIND_WORDS,
  type BotMemoryKind,
  botMemoryLineKind,
  hasStandingWords,
  isOwnerKind
} from '../bot-memory-line-kinds'
import { type BotMemoryFact, parseBotMemoryFacts } from '../bot-memory-lines'
import { redactSecretLike } from '../crash-reporting/crash-report-redaction'
import { splitAgentMemoryTopic } from './agent-memory-topics'

export const AGENT_MEMORY_SCOPES = ['you', 'project'] as const
export type AgentMemoryScopeName = (typeof AGENT_MEMORY_SCOPES)[number]

/** Longest fact a line may hold; details belong in a topic note. */
export const AGENT_MEMORY_FACT_MAX_CHARS = 400
/** Lines of each scope's MEMORY.md that go into a session. */
export const AGENT_MEMORY_LOADED_LINE_CAP = 120

export const AGENT_MEMORY_SEED = [
  '# Memory',
  '',
  // A comment, so no reader takes it for a fact.
  '<!-- One line per fact, newest first. Shared by every agent Orca runs. Change it with `orca memory`. -->',
  ''
].join('\n')

const KIND_ALIASES: Record<string, BotMemoryKind> = {
  rule: 'rule',
  prefers: 'preference',
  preference: 'preference',
  decided: 'decision',
  decision: 'decision',
  lesson: 'lesson',
  fact: 'fact'
}

export function parseAgentMemoryKind(value: string): BotMemoryKind | null {
  return KIND_ALIASES[value.trim().toLowerCase()] ?? null
}

/** The fact as one line, with its kind word first unless it already names one. */
export function composeAgentMemoryFact(text: string, kind: BotMemoryKind | null): string {
  const line = text.replace(/\s+/g, ' ').trim()
  if (kind === null || botMemoryLineKind(line).kind !== null) {
    return line
  }
  return `${BOT_MEMORY_KIND_WORDS[kind]}: ${line}`
}

/** Rules, preferences and decisions speak for the person, as do lines with standing words. */
export function speaksForPerson(fact: string): boolean {
  return isOwnerKind(botMemoryLineKind(fact).kind) || hasStandingWords(fact)
}

export type AgentMemoryFactRefusal =
  | { reason: 'empty' }
  | { reason: 'too-long' }
  | { reason: 'secret' }
  | { reason: 'duplicate'; line: string }
  | { reason: 'similar'; line: string }
  // Forca fork: health, money and family facts stay out of the synced memory.
  | { reason: 'sensitive'; line: string }
  | { reason: 'private-off'; line: string }
  | { reason: 'needs-person'; line: string }

/** Why a new fact may not join `memory`, or null when it may. */
export function refuseAgentMemoryFact(memory: string, fact: string): AgentMemoryFactRefusal | null {
  if (fact === '') {
    return { reason: 'empty' }
  }
  if (fact.length > AGENT_MEMORY_FACT_MAX_CHARS) {
    return { reason: 'too-long' }
  }
  if (redactSecretLike(fact) !== fact) {
    return { reason: 'secret' }
  }
  const words = factWords(fact)
  for (const entry of parseBotMemoryFacts(memory)) {
    const existing = factWords(entry.text)
    if (sameWords(words, existing)) {
      return { reason: 'duplicate', line: entry.text }
    }
    if (similarWords(words, existing)) {
      return { reason: 'similar', line: entry.text }
    }
  }
  return null
}

/** Facts whose text holds every one of `query`'s words, in file order. */
export function matchAgentMemoryFacts(memory: string, query: string): BotMemoryFact[] {
  const wanted = queryWords(query)
  if (wanted.length === 0) {
    return []
  }
  return parseBotMemoryFacts(memory).filter((fact) => {
    const text = fact.text.toLowerCase()
    return wanted.every((word) => text.includes(word))
  })
}

/** Lines of any Markdown text that hold at least one of `query`'s words, best match first. */
export function searchAgentMemoryText(
  text: string,
  query: string
): { line: string; score: number }[] {
  const words = queryWords(query)
  // "me" or "a" would match nearly every line; they count only when nothing longer was asked.
  const long = words.filter((word) => word.length >= 3)
  const wanted = (long.length > 0 ? long : words).map(
    (word) =>
      new RegExp(`(?:^|[^\\p{L}\\p{N}])${stem(word).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'u')
  )
  if (wanted.length === 0) {
    return []
  }
  const hits: { line: string; score: number }[] = []
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    const lower = line.toLowerCase()
    const score = wanted.filter((word) => word.test(lower)).length
    if (line !== '' && !/^(?:#|<!--)/.test(line) && score > 0) {
      hits.push({ line, score })
    }
  }
  return hits.sort((a, b) => b.score - a.score)
}

/** A word without its common English ending, so "deploying" finds "deploy", "deployed" and
 *  "deploys" (lines match at word starts). Short words stay whole. */
export function stem(word: string): string {
  const cut = word.replace(/(?:ations?|ings?|ed|es|ly|s)$/, '')
  return word.length > 5 && cut.length >= 4 ? cut : word
}

function queryWords(query: string): string[] {
  return [...new Set(query.toLowerCase().split(/\s+/).filter(Boolean))]
}

const STOP_WORDS = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'are', 'was', 'use'])

function factWords(text: string): Set<string> {
  // Forca fork: a topic tag is no part of what the fact says.
  const body = splitAgentMemoryTopic(text).text.replace(/^[A-Za-z]+(?:\s*\([^()]*\))?\s*:\s*/, '')
  return new Set(
    body
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter((word) => word.length >= 3 && !STOP_WORDS.has(word))
  )
}

function sameWords(a: Set<string>, b: Set<string>): boolean {
  return a.size > 0 && a.size === b.size && [...a].every((word) => b.has(word))
}

// Mostly the same words: likely the same fact restated, or an older version of it.
function similarWords(a: Set<string>, b: Set<string>): boolean {
  if (a.size < 3 || b.size < 3) {
    return false
  }
  const shared = [...a].filter((word) => b.has(word)).length
  return shared / (a.size + b.size - shared) >= 0.7
}
