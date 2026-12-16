// Forca fork: a project's knowledge base on the Memory page: the Markdown files in its repo folder
// (docs/knowledge unless the person picks another), decisions first, each read as a document.
// Orca never changes these files; the person may only say which folder is the knowledge base.
import { useCallback, useEffect, useState } from 'react'
import { BookOpen } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { CommentMarkdownAsync } from '@/components/comment-markdown/comment-markdown-lazy'
import { memoryErrorMessage } from '@/components/settings/memory/memory-settings-rpc'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { ProjectKnowledgeFile } from '../../../../shared/agent-memory/agent-memory-project-knowledge'
import { memoryChange, useMemoryBusy } from './memory-page-actions'
import { type MemoryProjectKnowledgeRpc, memoryProjectKnowledgeRpc } from './memory-page-rpc'
import { memoryDayLabel } from './memory-page-shelves'

type Listing = { folder: string; onThisMachine: boolean; files: ProjectKnowledgeFile[] }

// Drops frontmatter and the file's own "# Title" line: the page shows the title above it.
const bodyOf = (text: string): string =>
  text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n*/, '').replace(/^#\s+.*(?:\r?\n)+/, '')

export function MemoryProjectKnowledge({
  scopeKey,
  opened = null,
  rpc = memoryProjectKnowledgeRpc
}: {
  scopeKey: string
  /** A file just saved here (a repo path): the list reloads and opens it. */
  opened?: string | null
  /** The calls behind the view; fixtures pass their own. */
  rpc?: MemoryProjectKnowledgeRpc
}): React.JSX.Element {
  const t = useTranslate()
  const [listing, setListing] = useState<Listing | null>(null)
  const [open, setOpen] = useState<{ path: string; text: string } | null>(null)
  const [moving, setMoving] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { busy, run } = useMemoryBusy()

  const reload = useCallback(async () => {
    try {
      setListing(await rpc.list(scopeKey))
      setError(null)
    } catch (caught) {
      setError(memoryErrorMessage(caught))
    }
  }, [rpc, scopeKey])
  const show = useCallback(
    (path: string): void => {
      void rpc.read(scopeKey, path).then(
        (text) => setOpen({ path, text }),
        (caught: unknown) => setError(memoryErrorMessage(caught))
      )
    },
    [rpc, scopeKey]
  )
  useEffect(() => {
    void reload().then(() => {
      if (opened) {
        show(opened)
      }
    })
  }, [reload, show, opened])
  const move = (folder: string): void => {
    void run(async () => {
      const moved = await memoryChange(() => rpc.setFolder(scopeKey, folder), reload)
      if (moved.ok) {
        setMoving(null)
        setOpen(null)
      } else {
        setError(moved.error)
      }
    })
  }
  const meta = listing?.files.find((file) => file.path === open?.path)

  return (
    <section className="rounded-xl border border-border bg-card">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border px-3.5 py-2.5">
        <BookOpen className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <h2 className="text-[13px] font-medium">
          {t('fleet.memoryPage.knowledgeBase', 'Knowledge base')}
        </h2>
        {moving === null ? (
          <>
            <span className="min-w-0 truncate font-mono text-xs text-muted-foreground">
              {listing?.folder ?? ''}
            </span>
            <Button
              size="sm"
              variant="ghost-muted"
              className="ml-auto"
              disabled={busy || !listing}
              onClick={() => setMoving(listing?.folder ?? '')}
            >
              {t('fleet.memoryPage.changeFolder', 'Change folder')}
            </Button>
          </>
        ) : (
          <form
            className="ml-auto flex min-w-0 flex-1 items-center gap-1.5"
            onSubmit={(event) => {
              event.preventDefault()
              move(moving)
            }}
          >
            <Input
              autoFocus
              value={moving}
              onChange={(event) => setMoving(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  setMoving(null)
                }
              }}
              aria-label={t('fleet.memoryPage.folderLabel', 'Folder inside the repo')}
              placeholder="docs/knowledge"
              className="h-8 min-w-0 flex-1"
            />
            <Button size="sm" variant="ghost" type="button" onClick={() => setMoving(null)}>
              {t('fleet.memoryPage.cancel', 'Cancel')}
            </Button>
            <Button size="sm" type="submit" disabled={busy || moving.trim() === ''}>
              {t('fleet.memoryPage.save', 'Save')}
            </Button>
          </form>
        )}
      </header>
      <p className="px-3.5 pt-2.5 text-xs text-muted-foreground">
        {t(
          'fleet.memoryPage.knowledgeAbout',
          'Specs and decisions kept in the repo, so the team gets them with the code. Every session here sees their titles, and search looks inside them. Orca never changes these files.'
        )}
      </p>
      {error ? (
        <div
          role="alert"
          className="mx-3.5 mt-2.5 flex items-center gap-3 rounded-lg border border-destructive/40 px-3 py-2 text-[13px] text-destructive"
        >
          <span className="min-w-0 flex-1">{error}</span>
          <Button size="sm" variant="outline" onClick={() => void reload()}>
            {t('fleet.memoryPage.retry', 'Try again')}
          </Button>
        </div>
      ) : null}
      <div className="p-3.5">
        {listing === null ? (
          error ? null : (
            <p className="text-xs text-muted-foreground">
              {t('fleet.memoryPage.knowledgeLoading', 'Reading the knowledge base…')}
            </p>
          )
        ) : !listing.onThisMachine ? (
          <p className="text-[13px] text-muted-foreground">
            {t(
              'fleet.memoryPage.knowledgeElsewhere',
              'This repo is not on this machine, so its knowledge base cannot be read here.'
            )}
          </p>
        ) : listing.files.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">
            {t(
              'fleet.memoryPage.projectKnowledgeEmpty',
              'No Markdown files in {{folder}} yet. Put decisions in decisions/ and specs in specs/, or pick a folder you already use, like fleet/plans.',
              { folder: listing.folder }
            )}
          </p>
        ) : (
          <div className="grid grid-cols-[minmax(0,17rem)_minmax(0,1fr)] gap-3 @max-[60rem]/rail-page:grid-cols-1">
            <ul
              aria-label={t('fleet.memoryPage.knowledgeFiles', 'Knowledge base files')}
              className="flex max-h-[28rem] flex-col gap-0.5 overflow-y-auto"
            >
              {listing.files.map((file) => (
                <li key={file.path}>
                  <button
                    type="button"
                    onClick={() => show(file.path)}
                    aria-current={open?.path === file.path ? 'page' : undefined}
                    className={cn(
                      'w-full rounded-lg px-2.5 py-1.5 text-left hover:bg-accent',
                      open?.path === file.path && 'bg-accent',
                      !file.current && 'opacity-60'
                    )}
                  >
                    <span className="block truncate text-[13px]">{file.title}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {[
                        file.kind === 'decision'
                          ? t('fleet.memoryPage.decision', 'Decision')
                          : file.kind === 'spec'
                            ? t('fleet.memoryPage.spec', 'Spec')
                            : t('fleet.memoryPage.note', 'Note'),
                        file.current ? null : t('fleet.memoryPage.replaced', 'replaced'),
                        memoryDayLabel(file.date ?? file.updated.slice(0, 10))
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <article className="min-w-0 rounded-lg border border-border px-5 py-4">
              {open ? (
                <>
                  <h3 className="text-[17px] font-semibold">{meta?.title ?? open.path}</h3>
                  <p className="mt-0.5 mb-3 font-mono text-[11px] text-muted-foreground">
                    {open.path}
                  </p>
                  <CommentMarkdownAsync
                    content={bodyOf(open.text)}
                    variant="document"
                    className="text-[13.5px] leading-relaxed"
                    fallbackClassName="whitespace-pre-wrap"
                  />
                </>
              ) : (
                <p className="text-[13px] text-muted-foreground">
                  {t('fleet.memoryPage.projectKnowledgePick', 'Pick a file to read it.')}
                </p>
              )}
            </article>
          </div>
        )}
      </div>
    </section>
  )
}
