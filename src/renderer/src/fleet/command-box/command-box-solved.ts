// Forca fork (fleet/plans/command-box.md, step 6): "Solved before" rows for a question typed in the
// box: memory lines that share its key words, like a lesson saved the last time this came up.
// Pure: which words to search for, and which of the memory's answers are worth a row.
import { stem } from '../../../../shared/agent-memory/agent-memory-facts'

/** A memory line as `memory.search` returns it. */
export type CommandBoxMemoryHit = { scope: string; file: string; line: string }

/** A "Solved before" row: the line, cleaned, and which memory it came from. */
export type CommandBoxSolved = { text: string; source: 'you' | 'project' | 'knowledge' }

const QUESTION_STARTS = new Set([
  'why',
  'how',
  'what',
  'where',
  'when',
  'which',
  'who',
  'does',
  'do',
  'did',
  'is',
  'are',
  'can',
  'could',
  'should'
])

// Words every question has; searching them finds every line.
const COMMON = new Set([
  ...QUESTION_STARTS,
  'the',
  'and',
  'for',
  'with',
  'this',
  'that',
  'there',
  'from',
  'into',
  'not',
  'but',
  'any',
  'all',
  'its',
  'our',
  'your',
  'you',
  'was',
  'were',
  'has',
  'have',
  'had',
  'get',
  'gets',
  'got',
  'keep',
  'keeps',
  'make',
  'makes',
  'still',
  'again',
  'way',
  'about',
  'some',
  'when',
  'then',
  'than',
  'them',
  'they',
  'would',
  'will'
])

const MAX_WORDS = 6
const MAX_ROWS = 2

/** The key words of a question, or null when the text is not a question. */
export function solvedBeforeWords(text: string): string[] | null {
  const trimmed = text.trim()
  const words = trimmed.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}-]*/gu) ?? []
  const question = trimmed.endsWith('?') || QUESTION_STARTS.has(words[0] ?? '')
  if (!question || trimmed.includes('\n')) {
    return null
  }
  const keys = [...new Set(words.filter((word) => word.length >= 3 && !COMMON.has(word)))]
  return keys.length > 0 ? keys.slice(0, MAX_WORDS) : null
}

/** A memory line without its list mark, date and "· topic: … · from: …" tail. */
export function cleanMemoryLine(line: string): string {
  return line
    .replace(/^[-*]\s+/, '')
    .replace(/^\d{4}-\d{2}-\d{2}\s+/, '')
    .split(' · ')[0]
    .trim()
}

function sourceOf(scope: string): CommandBoxSolved['source'] {
  return scope === 'you' ? 'you' : scope === 'knowledge' ? 'knowledge' : 'project'
}

/**
 * The best memory lines for the words: at least two of them in the line (or the one word, when
 * only one was asked), most words first. Lessons go before other lines that match as well.
 */
export function pickSolvedBefore(
  hits: readonly CommandBoxMemoryHit[],
  words: readonly string[]
): CommandBoxSolved[] {
  const patterns = words.map(
    (word) =>
      new RegExp(`(?:^|[^\\p{L}\\p{N}])${stem(word).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'u')
  )
  const needed = Math.min(2, words.length)
  const seen = new Set<string>()
  return hits
    .map((hit) => {
      const text = cleanMemoryLine(hit.line)
      const lower = text.toLowerCase()
      const score = patterns.filter((pattern) => pattern.test(lower)).length
      return { hit, text, score: score + (/^lesson\b/i.test(text) ? 0.5 : 0) }
    })
    .filter(({ text, score }) => {
      if (score < needed || !text || seen.has(text)) {
        return false
      }
      seen.add(text)
      return true
    })
    .sort((left, right) => right.score - left.score)
    .slice(0, MAX_ROWS)
    .map(({ hit, text }) => ({ text, source: sourceOf(hit.scope) }))
}
