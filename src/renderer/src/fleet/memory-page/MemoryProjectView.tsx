// Forca fork: a project on the Memory page: everything agents learned in this repo, by kind, each
// box with its facts in full and a line to add one; then where the project's knowledge base goes.
import { useRef, useState } from 'react'
import { BookOpen, Plus } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { memoryTopicLook, memoryToneStyle } from './memory-page-look'
import type { MemoryShelf } from './memory-page-shelves'
import { MemoryComposer, type MemoryComposerKind } from './MemoryComposer'
import { MemoryFactRow } from './MemoryFactRow'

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
  refresh
}: {
  shelf: MemoryShelf
  current: boolean
  refresh: () => Promise<void>
}): React.JSX.Element {
  const t = useTranslate()
  const input = useRef<HTMLInputElement>(null)
  const [kind, setKind] = useState('lesson')
  const kinds: MemoryComposerKind[] = [
    { id: 'rule', label: t('fleet.memoryPage.kindConvention', 'Convention') },
    { id: 'lesson', label: t('fleet.memoryPage.kindLesson', 'Lesson') },
    { id: 'fact', label: t('fleet.memoryPage.kindFact', 'Fact') },
    { id: 'decided', label: t('fleet.memoryPage.kindDecided', 'Decided') }
  ]
  return (
    <>
      <header className="mb-4">
        <div className="flex items-center gap-2.5">
          <h1 className="text-[21px] font-semibold tracking-tight">{shelf.label}</h1>
          {current ? (
            <span className="rounded bg-[color-mix(in_srgb,var(--status-success)_18%,transparent)] px-1.5 py-px text-[10.5px] text-[var(--status-success)]">
              {t('fleet.memoryPage.current', 'current')}
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          {t(
            'fleet.memoryPage.projectAbout',
            'What agents learn in this repo. Every line loads in every session here.'
          )}
        </p>
      </header>
      <div className="flex flex-col gap-4">
        <MemoryComposer
          ref={input}
          scopeKey={shelf.key}
          placeholder={t(
            'fleet.memoryPage.tellProject',
            'Add to this project…  e.g. “Tests live next to the file they test”'
          )}
          kinds={kinds}
          kind={kind}
          onKind={setKind}
          refresh={refresh}
        />
        <div className="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-3.5">
          {shelf.topics.map((topic) => {
            const look = memoryTopicLook(topic.id)
            return (
              <section
                key={topic.id}
                className="rounded-xl border border-border bg-card px-3.5 py-3"
              >
                <h3 className="mb-1 flex items-center gap-2 text-[13px] font-semibold">
                  <span
                    className="inline-flex items-center gap-1.5 rounded px-1.5 py-px text-[11px]"
                    style={memoryToneStyle(look.tone)}
                  >
                    <look.icon className="size-3" />
                    {topic.name}
                  </span>
                  <span className="ml-auto text-xs font-normal text-muted-foreground">
                    {topic.facts.length}
                  </span>
                </h3>
                <ul className="flex flex-col">
                  {topic.facts.map((fact) => (
                    <MemoryFactRow
                      key={fact.words}
                      scopeKey={shelf.key}
                      fact={fact}
                      refresh={refresh}
                      showKind={false}
                    />
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => {
                    setKind(KIND_OF_TOPIC[topic.id] ?? 'fact')
                    input.current?.focus()
                  }}
                  className="mt-1 flex items-center gap-1.5 px-2 py-1.5 text-xs text-muted-foreground hover:text-foreground"
                >
                  <Plus className="size-3.5" />
                  {t('fleet.memoryPage.addOne', 'Add to {{topic}}', { topic: topic.name })}
                </button>
              </section>
            )
          })}
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-dashed border-border px-3.5 py-3 text-[13px] text-muted-foreground">
          <BookOpen className="size-4 shrink-0" />
          <p>
            <span className="font-medium text-foreground">
              {t('fleet.memoryPage.projectKnowledge', 'Project knowledge')}
            </span>{' '}
            ·{' '}
            {t(
              'fleet.memoryPage.projectKnowledgeSoon',
              'Specs and decisions kept in this repo. Coming next: read them here, and save a decision as a file.'
            )}
          </p>
        </div>
      </div>
    </>
  )
}
