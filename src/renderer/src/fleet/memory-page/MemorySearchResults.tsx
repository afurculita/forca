// Forca fork: the Memory page's search: facts in every shelf, and notes by their full text, holding
// every word typed. The words are marked in each result, and a fact opens with itself picked out.
import { useEffect, useState } from 'react'
import { BookOpen } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import type { AgentMemoryKnowledgeMatch } from '../../../../shared/agent-memory/agent-memory-knowledge'
import { MemoryTopicIcon } from './MemoryTopicIcon'
import { type MemoryKnowledgeRpc, memoryPageRpc } from './memory-page-rpc'
import type { MemoryShelf } from './memory-page-shelves'
import { memoryFactBody } from './memory-page-shelves'
import type { MemoryView } from './MemoryNav'

const holdsAll = (text: string, words: readonly string[]): boolean => {
  const lower = text.toLowerCase()
  return words.every((word) => lower.includes(word))
}

const escape = (word: string): string => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Each part with where it starts in the joined text, used as its key. */
function withStarts(parts: readonly string[]): { part: string; start: number }[] {
  let at = 0
  return parts.map((part) => {
    const start = at
    at += part.length
    return { part, start }
  })
}

/** `text` with each of `words` wrapped in a mark. */
function Marked({ text, words }: { text: string; words: readonly string[] }): React.JSX.Element {
  if (words.length === 0) {
    return <>{text}</>
  }
  const pattern = new RegExp(`(${words.map(escape).join('|')})`, 'gi')
  return (
    <>
      {withStarts(text.split(pattern).filter(Boolean)).map(({ part, start }) => {
        const key = `${start}`
        return words.includes(part.toLowerCase()) ? (
          <mark key={key} className="rounded-sm bg-accent px-0.5 text-foreground">
            {part}
          </mark>
        ) : (
          <span key={key}>{part}</span>
        )
      })}
    </>
  )
}

const rowClass =
  'flex w-full items-center gap-3 rounded-lg border-b border-border/50 px-2 py-2.5 text-left text-[13px] hover:bg-accent/40'

export function MemorySearchResults({
  query,
  shelves,
  rpc = memoryPageRpc.knowledge,
  onOpen
}: {
  query: string
  shelves: readonly MemoryShelf[]
  rpc?: Pick<MemoryKnowledgeRpc, 'search'>
  onOpen: (view: MemoryView) => void
}): React.JSX.Element {
  const t = useTranslate()
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const [notes, setNotes] = useState<AgentMemoryKnowledgeMatch[]>([])
  useEffect(() => {
    let live = true
    // Only the answer for the words now typed is shown.
    rpc.search(query).then(
      (found) => live && setNotes(found),
      () => live && setNotes([])
    )
    return () => {
      live = false
    }
  }, [rpc, query])
  const facts = shelves.flatMap((shelf) =>
    shelf.topics.flatMap((topic) =>
      topic.facts
        .filter((fact) => holdsAll(fact.text, words))
        .map((fact) => ({ shelf, topic, fact }))
    )
  )
  return (
    <>
      <header className="mb-4">
        <h1 className="text-[21px] font-semibold tracking-tight">
          {t('fleet.memoryPage.results', 'Results for “{{query}}”', { query })}
        </h1>
        <p role="status" aria-live="polite" className="mt-0.5 text-[13px] text-muted-foreground">
          {t('fleet.memoryPage.resultsCount', '{{facts}} facts, {{notes}} notes', {
            facts: facts.length,
            notes: notes.length
          })}
        </p>
      </header>
      <ul className="flex flex-col">
        {facts.map(({ shelf, topic, fact }) => {
          return (
            <li key={`${shelf.key}:${fact.words}`}>
              <button
                type="button"
                onClick={() =>
                  onOpen({ kind: 'shelf', key: shelf.key, topic: topic.id, highlight: fact.words })
                }
                className={rowClass}
              >
                <span className="inline-flex shrink-0 items-center gap-1 rounded border border-border px-1.5 py-px text-[11px] text-muted-foreground">
                  <MemoryTopicIcon id={topic.id} className="size-3" />
                  {topic.name}
                </span>
                <span className="min-w-0 flex-1 truncate">
                  <Marked text={memoryFactBody(fact.text, {}).text} words={words} />
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {shelf.kind === 'you' ? t('fleet.memoryPage.you', 'You') : shelf.label}
                </span>
              </button>
            </li>
          )
        })}
        {notes.map((note) => (
          <li key={note.name}>
            <button
              type="button"
              onClick={() => onOpen({ kind: 'notes', note: note.name })}
              className={rowClass}
            >
              <BookOpen className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="shrink-0 font-medium">
                <Marked text={note.title} words={words} />
              </span>
              <span className="min-w-0 flex-1 truncate text-muted-foreground">
                <Marked text={note.line} words={words} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
