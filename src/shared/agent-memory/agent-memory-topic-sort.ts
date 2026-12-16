// Forca fork: where a You fact goes when nobody named a topic, the one-time sort of facts saved
// before topics existed, and the order a session reads facts in, so the line cap drops the least
// useful facts first, never a rule.
import type { BotMemoryKind } from '../bot-memory-line-kinds'
import { botMemoryLineKind } from '../bot-memory-line-kinds'
import { parseBotMemoryFacts } from '../bot-memory-lines'
import {
  type AgentMemoryTopic,
  agentMemoryTopicId,
  defaultYouTopic,
  splitAgentMemoryTopic
} from './agent-memory-topics'

// Words that place a fact in a starter topic. Never a health, money or family topic: those facts
// belong in the private store, and only the person moves a fact there.
const HINTS: readonly [topic: string, words: RegExp][] = [
  [
    'tools-setup',
    /\b(git|gh|zsh|bash|shell|terminal|cli|npm|pnpm|brew|ssh|macos|1password|keychain|editor|vs ?code|mcp|alias|signing|dotfiles?)\b/i
  ],
  ['career', /\b(recruiters?|jobs?|jd|cv|resume|linkedin|interviews?|hiring|employers?)\b/i],
  ['working-style', /\b(plain english|short sentences|tone|reply|replies|explain)\b/i]
]

/** A You fact's topic from its kind, else from its words; null when nothing fits. */
export function guessYouTopic(text: string, kind: BotMemoryKind | null): string | null {
  return (
    defaultYouTopic(kind ?? botMemoryLineKind(text).kind) ??
    HINTS.find(([, words]) => words.test(text))?.[0] ??
    null
  )
}

/** The fact with ` · topic: x` put before its source (" · from: …"), as a saved line holds it. */
function tagLine(raw: string, topic: string): string {
  const from = raw.search(/\s+\u00b7\s+from:/)
  return from === -1
    ? `${raw.trimEnd()} · topic: ${topic}`
    : `${raw.slice(0, from)} · topic: ${topic}${raw.slice(from)}`
}

/** MEMORY.md with each untagged fact given the topic its kind or words imply; the rest as they are. */
export function sortUntaggedYouFacts(text: string): string {
  const lines = text.split('\n')
  for (const fact of parseBotMemoryFacts(text)) {
    const { topic } = splitAgentMemoryTopic(fact.text)
    const guess = topic ? null : guessYouTopic(fact.text, null)
    if (guess) {
      lines[fact.line] = tagLine(lines[fact.line], guess)
    }
  }
  return lines.join('\n')
}

/**
 * A known topic for `name`: the same id, or one a slip of the keyboard away ("carrer", "tool-setup",
 * "rule"), so a typo files the fact where it belongs instead of starting a topic of its own.
 */
export function closestTopic(name: string, topics: readonly AgentMemoryTopic[]): string | null {
  const id = agentMemoryTopicId(name)
  if (!id) {
    return null
  }
  const near = (known: string): boolean =>
    known === id ||
    known === `${id}s` ||
    `${known}s` === id ||
    (Math.min(known.length, id.length) >= 5 && editDistance(known, id) <= 1)
  return topics.find((topic) => near(topic.id))?.id ?? null
}

function editDistance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i]
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + cost)
    }
    row = next
  }
  return row[b.length]
}

/**
 * The lines a session reads, in the order the cap should keep them: lines that are not facts first,
 * then rules, then each topic in the list's order (newest first inside one), untagged facts last.
 */
export function orderForSession(lines: readonly string[], order: readonly string[]): string[] {
  const rank = (line: string): number => {
    const fact = parseBotMemoryFacts(line)[0]
    if (!fact) {
      return -2
    }
    if (botMemoryLineKind(fact.text).kind === 'rule') {
      return -1
    }
    const at = order.indexOf(splitAgentMemoryTopic(fact.text).topic ?? '')
    return at === -1 ? order.length : at
  }
  return lines
    .map((line, at) => ({ line, at, rank: rank(line) }))
    .toSorted((a, b) => a.rank - b.rank || a.at - b.at)
    .map(({ line }) => line)
}
