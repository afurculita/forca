// Forca fork: a project on the Memory page: proposals for it waiting for an OK, one add box, then
// everything agents learned in this repo by kind, each box with its facts in full and a line to add
// one; then the project's knowledge base in its repo, read only.
import { useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import type { AgentMemoryInboxEntry } from '../../../../shared/agent-memory/agent-memory-inbox'
import type {
  AgentMemoryTopic,
  AgentMemoryTopicFact
} from '../../../../shared/agent-memory/agent-memory-topics'
import { MemoryTopicIcon } from './MemoryTopicIcon'
import type { MemoryShelf } from './memory-page-shelves'
import { MemoryComposer, type MemoryComposerKind } from './MemoryComposer'
import { MemoryFactRow } from './MemoryFactRow'
import { MemoryInboxBanner } from './MemoryInboxBanner'
import { MemoryProjectKnowledge } from './MemoryProjectKnowledge'
import { MemorySaveDecisionDialog } from './MemorySaveDecisionDialog'
import type { MemoryProjectKnowledgeRpc } from './memory-page-rpc'

// A project fact's kind is its box.
const KIND_OF_TOPIC: Record<string, string> = {
  conventions: 'rule',
  lessons: 'lesson',
  facts: 'fact',
  decisions: 'decided'
}

export function MemoryProjectView({
  shelf,
  current,
  inbox,
  labels,
  topics,
  highlight = null,
  knowledgeRpc,
  refresh
}: {
  shelf: MemoryShelf
  current: boolean
  inbox: readonly AgentMemoryInboxEntry[]
  labels: ReadonlyMap<string, string>
  topics: readonly AgentMemoryTopic[]
  highlight?: string | null
  /** Fixtures: the knowledge base's calls. */
  knowledgeRpc?: MemoryProjectKnowledgeRpc
  refresh: () => Promise<void>
}): React.JSX.Element {
  const t = useTranslate()
  const input = useRef<HTMLInputElement>(null)
  const [kind, setKind] = useState('lesson')
  // Save as decision file: the fact being saved, and the file saved last (opened in the list).
  const [deciding, setDeciding] = useState<AgentMemoryTopicFact | null>(null)
  const [savedFile, setSavedFile] = useState<string | null>(null)
  const kinds: MemoryComposerKind[] = [
    { id: 'rule', label: t('fleet.memoryPage.conventions', 'Conventions') },
    { id: 'lesson', label: t('fleet.memoryPage.lessons', 'Lessons') },
    { id: 'fact', label: t('fleet.memoryPage.facts', 'Facts') },
    { id: 'decided', label: t('fleet.memoryPage.decisions', 'Decisions') }
  ]
  return (
    <>
      <header className="mb-4">
        <div className="flex items-center gap-2.5">
          <h1 className="text-[21px] font-semibold tracking-tight">{shelf.label}</h1>
          {current ? (
            <span className="rounded border border-border px-1.5 text-[10.5px] text-muted-foreground">
              {t('fleet.memoryPage.current', 'current')}
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          {t(
            'fleet.memoryPage.projectExplain',
            'What agents learned in this repo. All of it is added to every new session here.'
          )}
        </p>
        <p className="mt-0.5 text-[12px] text-muted-foreground">
          {shelf.repoFile
            ? t(
                'fleet.memoryPage.projectInRepo',
                'Kept in the repo at {{path}}. Orca never commits it; commit it with your work.',
                { path: shelf.repoFile }
              )
            : t(
                'fleet.memoryPage.projectAtHome',
                "Kept in Orca's memory folder, because this repo is not on this computer."
              )}
        </p>
      </header>
      <div className="flex flex-col gap-4">
        <MemoryInboxBanner
          entries={inbox}
          scopeKey={shelf.key}
          labels={labels}
          topics={topics}
          refresh={refresh}
        />
        <MemoryComposer
          ref={input}
          scopeKey={shelf.key}
          label={t(
            'fleet.memoryPage.tellProjectLabel',
            'Something agents should know in this repo'
          )}
          placeholder={t(
            'fleet.memoryPage.tellProject',
            'Something agents should know in this repo'
          )}
          kinds={kinds}
          kind={kind}
          onKind={setKind}
          kindLabel={t('fleet.memoryPage.saveTo', 'Save to')}
          refresh={refresh}
        />
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(320px,100%),1fr))] gap-3">
          {shelf.topics.map((topic) => {
            return (
              <section
                key={topic.id}
                className="rounded-xl border border-border bg-card px-3 py-2.5"
              >
                <h2 className="mb-1 flex items-center gap-2 px-2 text-[13px] font-medium">
                  <MemoryTopicIcon id={topic.id} className="size-3.5 text-muted-foreground" />
                  {topic.name}
                  <span className="ml-auto text-xs font-normal tabular-nums text-muted-foreground">
                    {topic.facts.length}
                  </span>
                </h2>
                <ul className="flex flex-col">
                  {topic.facts.map((fact) => (
                    <MemoryFactRow
                      key={fact.words}
                      scopeKey={shelf.key}
                      fact={fact}
                      refresh={refresh}
                      showKind={false}
                      highlighted={highlight === fact.words}
                      {...(topic.id === 'decisions'
                        ? { onSaveAsFile: () => setDeciding(fact) }
                        : {})}
                    />
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => {
                    setKind(KIND_OF_TOPIC[topic.id] ?? 'fact')
                    input.current?.focus()
                  }}
                  className="mt-1 flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-muted-foreground hover:text-foreground"
                >
                  <Plus className="size-3.5" />
                  {t('fleet.memoryPage.addOne', 'Add to {{topic}}', { topic: topic.name })}
                </button>
              </section>
            )
          })}
        </div>
        <MemoryProjectKnowledge
          key={shelf.key}
          scopeKey={shelf.key}
          opened={savedFile}
          {...(knowledgeRpc ? { rpc: knowledgeRpc } : {})}
        />
        <MemorySaveDecisionDialog
          scopeKey={shelf.key}
          fact={deciding}
          onClose={() => setDeciding(null)}
          onSaved={(path) => {
            setDeciding(null)
            setSavedFile(path)
          }}
          refresh={refresh}
          {...(knowledgeRpc ? { rpc: knowledgeRpc } : {})}
        />
      </div>
    </>
  )
}
