// Forca fork: the Memory page's search: facts in every shelf, and notes, holding every word typed.
import { BookOpen } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import type { AgentMemoryKnowledgeNote } from '../../../../shared/agent-memory/agent-memory-knowledge'
import { memoryTopicLook, memoryToneStyle } from './memory-page-look'
import type { MemoryShelf } from './memory-page-shelves'
import { memoryFactBody } from './memory-page-shelves'
import type { MemoryView } from './MemoryNav'

const holdsAll = (text: string, words: readonly string[]): boolean => {
  const lower = text.toLowerCase()
  return words.every((word) => lower.includes(word))
}

export function MemorySearchResults({
  query,
  shelves,
  notes,
  onOpen
}: {
  query: string
  shelves: readonly MemoryShelf[]
  notes: readonly AgentMemoryKnowledgeNote[]
  onOpen: (view: MemoryView) => void
}): React.JSX.Element {
  const t = useTranslate()
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const facts = shelves.flatMap((shelf) =>
    shelf.topics.flatMap((topic) =>
      topic.facts
        .filter((fact) => holdsAll(fact.text, words))
        .map((fact) => ({ shelf, topic, fact }))
    )
  )
  const found = notes.filter((note) => holdsAll(`${note.title} ${note.snippet}`, words))
  return (
    <>
      <header className="mb-4">
        <h1 className="text-[21px] font-semibold tracking-tight">
          {t('fleet.memoryPage.results', 'Results for “{{query}}”', { query })}
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          {t('fleet.memoryPage.resultsCount', '{{facts}} facts, {{notes}} notes', {
            facts: facts.length,
            notes: found.length
          })}
        </p>
      </header>
      <ul className="flex flex-col">
        {facts.map(({ shelf, topic, fact }) => {
          const look = memoryTopicLook(topic.id)
          return (
            <li key={`${shelf.key}:${fact.words}`}>
              <button
                type="button"
                onClick={() => onOpen({ kind: 'shelf', key: shelf.key, topic: topic.id })}
                className="flex w-full items-center gap-3 rounded-lg border-b border-border/50 px-2 py-2.5 text-left text-[13px] hover:bg-accent/40"
              >
                <span
                  className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-px text-[11px]"
                  style={memoryToneStyle(look.tone)}
                >
                  <look.icon className="size-3" />
                  {topic.name}
                </span>
                <span className="min-w-0 flex-1 truncate">
                  {memoryFactBody(fact.text, {}).text}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {shelf.kind === 'you' ? t('fleet.memoryPage.you', 'You') : shelf.label}
                </span>
              </button>
            </li>
          )
        })}
        {found.map((note) => (
          <li key={note.name}>
            <button
              type="button"
              onClick={() => onOpen({ kind: 'notes', note: note.name })}
              className="flex w-full items-center gap-3 rounded-lg border-b border-border/50 px-2 py-2.5 text-left text-[13px] hover:bg-accent/40"
            >
              <BookOpen className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="font-medium">{note.title}</span>
              <span className="min-w-0 flex-1 truncate text-muted-foreground">{note.snippet}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
