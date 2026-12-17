// Import by paste: the person runs Orca's prompt in ChatGPT, Gemini or another AI and pastes the
// answer. The answer is data for the inbox; its section headings only pick each line's kind.
import type { BotMemoryKind } from '../bot-memory-line-kinds'
import {
  type FileImportFacts,
  finishImportFacts,
  markdownLines,
  stripImportMarks
} from './agent-memory-file-import'

export const PASTE_IMPORT_SOURCES = ['chatgpt', 'gemini', 'other'] as const
export type PasteImportSource = (typeof PASTE_IMPORT_SOURCES)[number]

/** What the person runs in the other AI. Kept in English: it is read by a model, not shown as UI. */
export const PASTE_IMPORT_PROMPT = `List everything you have stored or learned about me from our past conversations, so I can move it to another assistant. Keep my own words where you can, above all for rules and preferences.

Use these sections, in this order:

## Instructions
Rules I asked you to follow from now on: tone, format, "always do X", "never do Y", and corrections I made.

## Identity
Name, location, languages, and interests I told you about.

## Career
Current and past roles, companies, and skill areas.

## Projects
Things I built or committed to. One line per project: its name first, then what it does, its status and key decisions.

## Preferences
Opinions, tastes and ways of working that apply broadly.

Write one entry per line, oldest first, as:
[YYYY-MM-DD] - The entry.
Use [unknown] when you don't know the date. Leave out a section that has nothing.

Put the whole list in one code block. After it, say whether this is everything or whether more remains.`

// Which kind each section's lines are; a section not named here keeps plain facts.
const SECTIONS: readonly [RegExp, BotMemoryKind][] = [
  [/instruction|\brules?\b/i, 'rule'],
  [/preference/i, 'preference']
]

/** The text inside the answer's code blocks, or the whole answer when it has none. */
function unwrap(text: string): string {
  const blocks = [...text.matchAll(/^\s*(```|~~~)[^\n]*\n([\s\S]*?)^\s*\1\s*$/gm)].map(
    (match) => match[2]
  )
  return blocks.length > 0 ? blocks.join('\n') : text
}

function sectionName(line: string): string | null {
  const match =
    /^#{1,6}\s+(.+)$/.exec(line) ??
    /^(?:\d+[.)]\s+)?\*\*([^*]+)\*\*:?\s*$/.exec(line) ??
    /^(?:\d+[.)]\s+)?([A-Z][A-Za-z ]{2,30}):\s*$/.exec(line)
  return match ? match[1].trim() : null
}

// Lines about the export itself, or the other AI saying it has nothing.
const CHATTER =
  /\b(complete set|more remain|that'?s everything|here'?s everything)\b|^(sorry|unfortunately|as an ai|i (do not|don'?t|can'?t|cannot) (have|access|remember|store)|i have no)\b/i

/** The facts in a pasted answer, each with the kind its section gives it. Chatter about the
 *  export itself ("this is the complete set") drops. */
export function pastedMemoryFacts(text: string): FileImportFacts {
  const found: { text: string; kind: BotMemoryKind | null }[] = []
  let kind: BotMemoryKind = 'fact'
  for (const raw of unwrap(text).split(/\r?\n/)) {
    const line = raw.trim()
    const section = sectionName(line)
    if (section !== null) {
      kind = SECTIONS.find(([pattern]) => pattern.test(section))?.[1] ?? 'fact'
      continue
    }
    for (const entry of markdownLines(line).map(stripImportMarks)) {
      if (entry.length >= 12 && !CHATTER.test(entry)) {
        found.push({ text: entry, kind })
      }
    }
  }
  return finishImportFacts(found)
}
