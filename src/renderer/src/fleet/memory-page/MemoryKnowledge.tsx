// Forca fork: the Memory page's Knowledge tab: the general knowledge base, specs and decisions not
// tied to one project. Notes on the left; the open note on the right, read as Markdown or edited.
// Every agent finds these notes with `orca memory search`; only the person changes them.
import { useCallback, useEffect, useState } from 'react'
import { FilePlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { CommentMarkdownAsync } from '@/components/comment-markdown/comment-markdown-lazy'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { memoryErrorMessage } from '@/components/settings/memory/memory-settings-rpc'
import type { AgentMemoryKnowledgeNote } from '../../../../shared/agent-memory/agent-memory-knowledge'
import { type MemoryKnowledgeRpc, memoryPageRpc } from './memory-page-rpc'
import { memoryDayLabel } from './memory-page-shelves'

type Open = { name: string; text: string; editing: boolean; draft: string; deleting: boolean }

export function MemoryKnowledge({
  rpc = memoryPageRpc.knowledge
}: {
  /** The calls behind the tab; fixtures pass their own. */
  rpc?: MemoryKnowledgeRpc
}): React.JSX.Element {
  const t = useTranslate()
  const [notes, setNotes] = useState<AgentMemoryKnowledgeNote[] | null>(null)
  const [open, setOpen] = useState<Open | null>(null)
  const [title, setTitle] = useState('')
  const [error, setError] = useState<string | null>(null)

  const run = useCallback(async (work: () => Promise<void>) => {
    try {
      await work()
      setError(null)
    } catch (caught) {
      setError(memoryErrorMessage(caught))
    }
  }, [])
  const reload = useCallback(() => run(async () => setNotes(await rpc.list())), [rpc, run])
  useEffect(() => {
    void reload()
  }, [reload])

  const show = (name: string, editing = false): Promise<void> =>
    run(async () => {
      const text = await rpc.read(name)
      setOpen({ name, text, editing, draft: text, deleting: false })
    })
  const create = (): void => {
    const named = title.trim()
    if (!named) {
      return
    }
    void run(async () => {
      const name = await rpc.write({ title: named, text: `# ${named}\n\n` })
      setTitle('')
      await reload()
      await show(name, true)
    })
  }
  const save = (note: Open): void => {
    void run(async () => {
      await rpc.write({ name: note.name, text: note.draft })
      setOpen({ ...note, text: note.draft, editing: false })
      await reload()
    })
  }
  const remove = (note: Open): void => {
    if (!note.deleting) {
      setOpen({ ...note, deleting: true })
      return
    }
    void run(async () => {
      await rpc.remove(note.name)
      setOpen(null)
      await reload()
    })
  }

  return (
    <div className="flex min-h-0 flex-1 gap-6">
      <nav className="flex w-56 shrink-0 flex-col gap-2">
        <div className="flex items-center gap-1.5">
          <Input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                create()
              }
            }}
            placeholder={t('fleet.memoryPage.knowledgeNew', 'New note title…')}
            className="h-8"
          />
          <Button
            size="icon-sm"
            variant="outline"
            onClick={create}
            aria-label={t('fleet.memoryPage.knowledgeCreate', 'Create note')}
          >
            <FilePlus className="size-3.5" />
          </Button>
        </div>
        <ul className="flex flex-col">
          {(notes ?? []).map((note) => (
            <li key={note.name}>
              <button
                type="button"
                onClick={() => void show(note.name)}
                aria-current={open?.name === note.name ? 'page' : undefined}
                className={cn(
                  'flex w-full flex-col rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-foreground/[0.04]',
                  open?.name === note.name && 'bg-accent text-accent-foreground'
                )}
              >
                <span className="truncate">{note.title}</span>
                <span className="text-xs text-muted-foreground">
                  {memoryDayLabel(note.updated.slice(0, 10)) ?? ''}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <section className="flex min-w-0 max-w-4xl flex-1 flex-col gap-3 overflow-y-auto">
        {error ? <p className="text-xs text-destructive">{error}</p> : null}
        {open ? (
          <>
            <div className="flex items-center justify-end gap-1.5">
              {open.editing ? (
                <>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setOpen({ ...open, editing: false, draft: open.text })}
                  >
                    {t('fleet.memoryPage.knowledgeCancel', 'Cancel')}
                  </Button>
                  <Button size="sm" onClick={() => save(open)}>
                    {t('fleet.memoryPage.knowledgeSave', 'Save')}
                  </Button>
                </>
              ) : (
                <>
                  <Button size="sm" variant="ghost" onClick={() => remove(open)}>
                    {open.deleting
                      ? t('fleet.memoryPage.knowledgeDeleteSure', 'Click again to delete')
                      : t('fleet.memoryPage.knowledgeDelete', 'Delete')}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setOpen({ ...open, editing: true })}
                  >
                    {t('fleet.memoryPage.knowledgeEdit', 'Edit')}
                  </Button>
                </>
              )}
            </div>
            {open.editing ? (
              <Textarea
                value={open.draft}
                onChange={(event) => setOpen({ ...open, draft: event.target.value })}
                className="min-h-[24rem] flex-1 font-mono text-[13px]"
                aria-label={t('fleet.memoryPage.knowledgeText', 'Note text')}
              />
            ) : (
              <CommentMarkdownAsync
                content={open.text}
                variant="document"
                className="text-[13px]"
              />
            )}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            {notes && notes.length === 0
              ? t(
                  'fleet.memoryPage.knowledgeEmpty',
                  'No notes yet. Write down specs and decisions that are not tied to one project. Every agent can search them; only you change them.'
                )
              : t('fleet.memoryPage.knowledgePick', 'Pick a note, or start a new one.')}
          </p>
        )}
      </section>
    </div>
  )
}
