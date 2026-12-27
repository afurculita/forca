// Forca fork: guesses which project a new call is about (fleet/plans/calls.md, phase 3).
// Pure scoring over the call's words, its calendar event and each project's match rules.
import type { CallMeta } from './call-types'

export type CallGuessProject = {
  id: string
  /** The project's display name and folder name. */
  names: string[]
  /** Match rules: words that point at this project. */
  words: string[]
  /** Match rules: guest email domains, like "acme.com". */
  domains: string[]
  /** Task key prefixes, like "FOR". */
  prefixes: string[]
}

export type CallGuessEvent = { title: string; attendeeEmails: string[] }

export type CallGuessInput = {
  title: string
  /** The whole transcript as plain text. */
  text: string
  event: CallGuessEvent | null
}

export type CallGuess = {
  owner: string
  score: number
  /** Short reasons, shown next to the guess. */
  reasons: string[]
}

const MIN_SCORE = 3
const MAX_TEXT_HITS = 5

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function countWord(haystack: string, word: string): number {
  const needle = word.trim()
  if (needle.length < 3) {
    return 0
  }
  const pattern = new RegExp(
    `(^|[^\\p{L}\\p{N}])${escapeRegExp(needle)}(?=$|[^\\p{L}\\p{N}])`,
    'giu'
  )
  return haystack.match(pattern)?.length ?? 0
}

function taskKeysSaid(text: string, prefixes: readonly string[]): string[] {
  const keys = new Set<string>()
  for (const prefix of prefixes) {
    if (!prefix) {
      continue
    }
    const key = escapeRegExp(prefix.toUpperCase())
    // "for 30 days" is speech, not FOR-30: without a hyphen the prefix must be in capitals.
    const hyphened = new RegExp(`\\b${key}-(\\d{1,6})\\b`, 'gi')
    const capitals = new RegExp(`\\b${key}\\s?(\\d{1,6})\\b`, 'g')
    const found = [...text.matchAll(hyphened), ...text.matchAll(capitals)]
    for (const match of found.sort((a, b) => (a.index ?? 0) - (b.index ?? 0))) {
      keys.add(`${prefix.toUpperCase()}-${match[1]}`)
    }
  }
  return [...keys]
}

function saidText(word: string, said: number): string {
  if (said === 1) {
    return `"${word}" said once`
  }
  return `"${word}" said ${said === MAX_TEXT_HITS ? `${said}+` : said} times`
}

function domainOf(email: string): string {
  return email.slice(email.lastIndexOf('@') + 1).toLowerCase()
}

function scoreProject(input: CallGuessInput, project: CallGuessProject): CallGuess {
  const reasons: string[] = []
  let score = 0
  const heading = `${input.title}\n${input.event?.title ?? ''}`
  for (const name of project.names) {
    if (countWord(heading, name) > 0) {
      score += 4
      reasons.push(`title says "${name}"`)
    } else {
      const said = Math.min(countWord(input.text, name), MAX_TEXT_HITS)
      if (said > 0) {
        score += 1 + said
        reasons.push(saidText(name, said))
      }
    }
  }
  for (const word of project.words) {
    if (countWord(heading, word) > 0) {
      score += 3
      reasons.push(`title says "${word}"`)
      continue
    }
    const said = Math.min(countWord(input.text, word), MAX_TEXT_HITS)
    if (said > 0) {
      score += said
      reasons.push(saidText(word, said))
    }
  }
  const keys = taskKeysSaid(`${heading}\n${input.text}`, project.prefixes)
  if (keys.length > 0) {
    score += 3 * Math.min(keys.length, 3)
    reasons.push(`mentions ${keys.slice(0, 3).join(', ')}`)
  }
  const domains = new Set(project.domains.map((domain) => domain.trim().toLowerCase()))
  const guests = new Set(
    (input.event?.attendeeEmails ?? []).map(domainOf).filter((domain) => domains.has(domain))
  )
  if (guests.size > 0) {
    score += 4
    reasons.push(`guests from ${[...guests].join(', ')}`)
  }
  return { owner: project.id, score, reasons }
}

/** The best project, or null when nothing points clearly at one. */
export function guessCallProject(
  input: CallGuessInput,
  projects: readonly CallGuessProject[]
): CallGuess | null {
  const ranked = projects
    .map((project) => scoreProject(input, project))
    .filter((guess) => guess.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score)
  const [best, second] = ranked
  if (!best) {
    return null
  }
  // A near tie is no guess: better to ask than to pick the wrong project.
  if (second && second.score * 1.5 > best.score) {
    return null
  }
  return best
}

/** Changes when match rules or projects change, so old guesses are made again. */
export function guessRulesStamp(projects: readonly CallGuessProject[]): string {
  return JSON.stringify(projects.map((p) => [p.id, p.names, p.words, p.domains, p.prefixes]).sort())
}

/** A call in the list, with the project guess while it has no owner. */
export type CallWithGuess = CallMeta & { guess: CallGuess | null }
