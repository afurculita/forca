// Forca fork: General notes, the knowledge base for specs and decisions not tied to one project.
// Notes on the left, each with its first line; the open note on the right, read as a document or
// edited in place. Every agent finds these with `orca memory search`; only the person changes them.
import { useCallback, useEffect, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { CommentMarkdownAsync } from '@/components/comment-markdown/comment-markdown-lazy'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { AgentMemoryKnowledgeNote } from '../../../../shared/agent-memory/agent-memory-knowledge'
import { memoryChange } from './memory-page-actions'
import { type MemoryKnowledgeRpc, memoryPageRpc } from './memory-page-rpc'
import { memoryDayLabel } from './memory-page-shelves'

type Open = { name: string; text: string; editing: boolean; draft: string; deleting: boolean }

// Drops the note's own "# Title" line: the page shows the title above it.
const bodyOf = (text: string): string => text.replace(/^#\s+.*(?:\r?\n)+/, '')

export function MemoryKnowledge({
  rpc = memoryPageRpc.knowledge,
  initialNote = null,
  refresh
}: {
  /** The calls behind the view; fixtures pass their own. */
  rpc?: MemoryKnowledgeRpc
  initialNote?: string | null
  /** Tells the page a note changed (its count and search). */
  refresh: () => Promise<void>
}): React.JSX.Element {
  const t = useTranslate()
  const [notes, setNotes] = useState<AgentMemoryKnowledgeNote[] | null>(null)
  const [open, setOpen] = useState<Open | null>(null)
  const [naming, setNaming] = useState<string | null>(null)

  const reload = useCallback(async () => setNotes(await rpc.list()), [rpc])
  const show = useCallback(
    async (name: string, editing = false) => {
      const text = await rpc.read(name)
      setOpen({ name, text, editing, draft: text, deleting: false })
    },
    [rpc]
  )
  useEffect(() => {
    void reload()
    if (initialNote) {
      void show(initialNote)
    }
  }, [reload, show, initialNote])

  const after = async (): Promise<void> => {
    await reload()
    await refresh()
  }
  const create = (): void => {
    const title = naming?.trim()
    setNaming(null)
    if (title) {
      void memoryChange(async () => {
        const name = await rpc.write({ title, text: `# ${title}\n\n` })
        await show(name, true)
      }, after)
    }
  }
  const save = (note: Open): void => {
    void memoryChange(async () => {
      await rpc.write({ name: note.name, text: note.draft })
      setOpen({ ...note, text: note.draft, editing: false })
    }, after)
  }
  const remove = (note: Open): void => {
    if (!note.deleting) {
      setOpen({ ...note, deleting: true })
      return
    }
    void memoryChange(async () => {
      await rpc.remove(note.name)
      setOpen(null)
    }, after)
  }
  const meta = notes?.find((note) => note.name === open?.name)

  return (
    <>
      <header className="mb-4 flex items-end gap-3">
        <div>
          <h1 className="text-[21px] font-semibold tracking-tight">
            {t('fleet.memoryPage.notes', 'General notes')}
          </h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            {t(
              'fleet.memoryPage.notesAbout',
              'Specs and decisions that aren’t tied to one project.'
            )}
          </p>
        </div>
        <p className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
          <Search className="size-3.5" />
          {t('fleet.memoryPage.notesWho', 'Every agent can search these. Only you change them.')}
        </p>
      </header>
      <div className="grid min-h-[470px] grid-cols-[250px_1fr] overflow-hidden rounded-xl border border-border">
        <nav className="flex flex-col gap-0.5 border-r border-border bg-card p-2">
          {naming === null ? (
            <Button size="sm" variant="outline" className="mb-1.5" onClick={() => setNaming('')}>
              <Plus className="size-3.5" />
              {t('fleet.memoryPage.newNote', 'New note')}
            </Button>
          ) : (
            <Input
              autoFocus
              value={naming}
              onChange={(event) => setNaming(event.target.value)}
              onBlur={create}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                  create()
                }
                if (event.key === 'Escape') {
                  setNaming(null)
                }
              }}
              placeholder={t('fleet.memoryPage.newNoteTitle', 'Title of the new note…')}
              className="mb-1.5 h-8"
            />
          )}
          {(notes ?? []).map((note) => (
            <button
              key={note.name}
              type="button"
              onClick={() => void show(note.name)}
              aria-current={open?.name === note.name ? 'page' : undefined}
              className={cn(
                'rounded-lg px-2.5 py-2 text-left hover:bg-accent',
                open?.name === note.name && 'bg-accent'
              )}
            >
              <span className="block truncate text-[13px] font-medium">{note.title}</span>
              <span className="block truncate text-[11.5px] text-muted-foreground">
                {note.snippet || memoryDayLabel(note.updated.slice(0, 10))}
              </span>
            </button>
          ))}
        </nav>
        <article className="min-w-0 overflow-y-auto px-7 py-5">
          {open ? (
            <>
              <h2 className="text-[20px] font-semibold">{meta?.title ?? open.name}</h2>
              <div className="mt-1 mb-4 flex items-center gap-2.5 text-xs text-muted-foreground">
                {meta
                  ? t('fleet.memoryPage.updated', 'Updated {{day}}', {
                      day: memoryDayLabel(meta.updated.slice(0, 10)) ?? ''
                    })
                  : null}
                <span className="rounded-full border border-border px-2 py-px">
                  {t('fleet.memoryPage.synced', 'Synced to your machines')}
                </span>
                <span className="ml-auto flex gap-1.5">
                  {open.editing ? (
                    <>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setOpen({ ...open, editing: false, draft: open.text })}
                      >
                        {t('fleet.memoryPage.cancel', 'Cancel')}
                      </Button>
                      <Button size="sm" onClick={() => save(open)}>
                        {t('fleet.memoryPage.save', 'Save')}
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button size="sm" variant="ghost" onClick={() => remove(open)}>
                        {open.deleting
                          ? t('fleet.memoryPage.deleteSure', 'Click again to delete')
                          : t('fleet.memoryPage.delete', 'Delete')}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setOpen({ ...open, editing: true })}
                      >
                        {t('fleet.memoryPage.edit', 'Edit')}
                      </Button>
                    </>
                  )}
                </span>
              </div>
              {open.editing ? (
                <Textarea
                  autoFocus
                  value={open.draft}
                  onChange={(event) => setOpen({ ...open, draft: event.target.value })}
                  variant="code"
                  className="min-h-[22rem]"
                  aria-label={t('fleet.memoryPage.noteText', 'Note text')}
                />
              ) : (
                <CommentMarkdownAsync
                  content={bodyOf(open.text)}
                  variant="document"
                  className="text-[13.5px] leading-relaxed"
                  fallbackClassName="whitespace-pre-wrap"
                />
              )}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              {notes && notes.length === 0
                ? t(
                    'fleet.memoryPage.notesEmpty',
                    'No notes yet. Start one for anything every agent should know, like a release checklist or how you name things.'
                  )
                : t('fleet.memoryPage.notesPick', 'Pick a note, or start a new one.')}
            </p>
          )}
        </article>
      </div>
    </>
  )
}
