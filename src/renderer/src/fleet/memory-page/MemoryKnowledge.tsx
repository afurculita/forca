// Forca fork: General notes, the knowledge base for specs and decisions not tied to one project.
// Notes on the left, each with its first line; the open note on the right, read as a document or
// edited in place. Every agent finds these with `orca memory search`; only the person changes them.
import { useCallback, useEffect, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { CommentMarkdownAsync } from '@/components/comment-markdown/comment-markdown-lazy'
import { memoryErrorMessage } from '@/components/settings/memory/memory-settings-rpc'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { AgentMemoryKnowledgeNote } from '../../../../shared/agent-memory/agent-memory-knowledge'
import { memoryChange, useMemoryBusy } from './memory-page-actions'
import { dropMemoryDraft, hasMemoryDraft, keepMemoryDraft, memoryDraft } from './memory-page-drafts'
import { type MemoryKnowledgeRpc, memoryPageRpc } from './memory-page-rpc'
import { memoryDayLabel } from './memory-page-shelves'

// Drops the note's own "# Title" line: the page shows the title above it.
const bodyOf = (text: string): string => text.replace(/^#\s+.*(?:\r?\n)+/, '')
const draftKey = (name: string): string => `note:${name}`

type Failure = { message: string; retry: () => void }
type OpenNote = { name: string; text: string }

// Module level so the retry can call the same load again (a component closure can't name itself).
async function loadNotes(
  rpc: MemoryKnowledgeRpc,
  setNotes: (notes: AgentMemoryKnowledgeNote[]) => void,
  setFailed: (failed: Failure | null) => void
): Promise<void> {
  try {
    setNotes(await rpc.list())
    setFailed(null)
  } catch (caught) {
    setFailed({
      message: memoryErrorMessage(caught),
      retry: () => void loadNotes(rpc, setNotes, setFailed)
    })
  }
}

type NoteSetters = {
  setOpen: (open: OpenNote) => void
  setDraft: (draft: string | undefined) => void
  setDeleting: (deleting: boolean) => void
  setFailed: (failed: Failure | null) => void
}

async function openNote(
  rpc: MemoryKnowledgeRpc,
  name: string,
  editing: boolean,
  set: NoteSetters
): Promise<void> {
  try {
    const text = await rpc.read(name)
    set.setOpen({ name, text })
    // A draft left earlier comes back, so leaving the note never lost it.
    set.setDraft(memoryDraft(draftKey(name)) ?? (editing ? text : undefined))
    set.setDeleting(false)
    set.setFailed(null)
  } catch (caught) {
    set.setFailed({
      message: memoryErrorMessage(caught),
      retry: () => void openNote(rpc, name, editing, set)
    })
  }
}

export function MemoryKnowledge({
  rpc = memoryPageRpc.knowledge,
  initialNote = null,
  synced,
  refresh
}: {
  /** The calls behind the view; fixtures pass their own. */
  rpc?: MemoryKnowledgeRpc
  initialNote?: string | null
  /** Whether the memory syncs to the person's other machines. */
  synced: boolean
  /** Tells the page a note changed (its count and search). */
  refresh: () => Promise<void>
}): React.JSX.Element {
  const t = useTranslate()
  const [notes, setNotes] = useState<AgentMemoryKnowledgeNote[] | null>(null)
  const [open, setOpen] = useState<OpenNote | null>(null)
  // The open note's unsaved text; undefined when it is read, not edited.
  const [draft, setDraft] = useState<string | undefined>(undefined)
  const [deleting, setDeleting] = useState(false)
  const [naming, setNaming] = useState<string | null>(null)
  const [failed, setFailed] = useState<Failure | null>(null)
  const { busy, run } = useMemoryBusy()

  const reload = useCallback(() => loadNotes(rpc, setNotes, setFailed), [rpc])
  const show = useCallback(
    (name: string, editing = false) =>
      openNote(rpc, name, editing, { setOpen, setDraft, setDeleting, setFailed }),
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
  const report = (message: string, retry: () => void): void => setFailed({ message, retry })
  const edit = (name: string, text: string | undefined): void => {
    setDraft(text)
    if (text === undefined) {
      dropMemoryDraft(draftKey(name))
    } else {
      keepMemoryDraft(draftKey(name), text)
    }
  }
  const create = (): void => {
    const title = naming?.trim()
    setNaming(null)
    if (!title) {
      return
    }
    void run(async () => {
      const made = await memoryChange(() => rpc.write({ title, text: `# ${title}\n\n` }), after)
      if (made.ok) {
        await show(made.value, true)
      } else {
        report(made.error, () => {
          setNaming(title)
        })
      }
    })
  }
  const save = (name: string, text: string): void => {
    void run(async () => {
      const saved = await memoryChange(() => rpc.write({ name, text }), after)
      if (saved.ok) {
        edit(name, undefined)
        setOpen({ name, text })
        setFailed(null)
      } else {
        report(saved.error, () => save(name, text))
      }
    })
  }
  const remove = (name: string): void => {
    if (!deleting) {
      setDeleting(true)
      return
    }
    void run(async () => {
      const gone = await memoryChange(() => rpc.remove(name), after)
      if (gone.ok) {
        dropMemoryDraft(draftKey(name))
        setOpen(null)
        setDraft(undefined)
        setFailed(null)
      } else {
        report(gone.error, () => remove(name))
      }
    })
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
      {failed ? (
        <div
          role="alert"
          className="mb-3 flex items-center gap-3 rounded-lg border border-destructive/40 px-3 py-2 text-[13px] text-destructive"
        >
          <span className="min-w-0 flex-1">{failed.message}</span>
          <Button size="sm" variant="outline" onClick={failed.retry}>
            {t('fleet.memoryPage.retry', 'Try again')}
          </Button>
        </div>
      ) : null}
      <div className="grid min-h-[470px] grid-cols-[250px_1fr] overflow-hidden rounded-xl border border-border @max-[60rem]/rail-page:min-h-0 @max-[60rem]/rail-page:grid-cols-1">
        <nav
          aria-label={t('fleet.memoryPage.notes', 'General notes')}
          className="flex flex-col gap-0.5 overflow-y-auto border-r border-border bg-card p-2 @max-[60rem]/rail-page:max-h-56 @max-[60rem]/rail-page:border-r-0 @max-[60rem]/rail-page:border-b"
        >
          {naming === null ? (
            <Button
              size="sm"
              variant="outline"
              className="mb-1.5"
              disabled={busy}
              onClick={() => setNaming('')}
            >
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
          {notes === null && !failed ? (
            <p className="px-2.5 py-2 text-xs text-muted-foreground">
              {t('fleet.memoryPage.notesLoading', 'Reading the notes…')}
            </p>
          ) : null}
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
              <span className="flex items-center gap-1.5 text-[13px] font-medium">
                <span className="truncate">{note.title}</span>
                {hasMemoryDraft(draftKey(note.name)) ? (
                  <span className="shrink-0 text-[10.5px] font-normal text-muted-foreground">
                    {t('fleet.memoryPage.unsaved', 'unsaved')}
                  </span>
                ) : null}
              </span>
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
                  {synced
                    ? t('fleet.memoryPage.synced', 'Synced to your machines')
                    : t('fleet.memoryPage.onThisDevice', 'On this device only')}
                </span>
                <span className="ml-auto flex gap-1.5">
                  {draft !== undefined ? (
                    <>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={busy}
                        onClick={() => edit(open.name, undefined)}
                      >
                        {t('fleet.memoryPage.cancel', 'Cancel')}
                      </Button>
                      <Button
                        size="sm"
                        disabled={busy || draft === open.text}
                        onClick={() => save(open.name, draft)}
                      >
                        {t('fleet.memoryPage.save', 'Save')}
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={busy}
                        onClick={() => remove(open.name)}
                      >
                        {deleting
                          ? t('fleet.memoryPage.deleteSure', 'Click again to delete')
                          : t('fleet.memoryPage.delete', 'Delete')}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => edit(open.name, open.text)}
                      >
                        {t('fleet.memoryPage.edit', 'Edit')}
                      </Button>
                    </>
                  )}
                </span>
              </div>
              {draft !== undefined ? (
                <Textarea
                  autoFocus
                  value={draft}
                  onChange={(event) => edit(open.name, event.target.value)}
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
