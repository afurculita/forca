// Forca fork: Save as decision file. A project's decision becomes a Markdown file in its repo's
// knowledge base, but only when the person clicks Save here, after seeing the path and the text.
// Orca writes the new file and never commits it; it shows up as a change to commit.
import { useEffect, useId, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { memoryErrorMessage } from '@/components/settings/memory/memory-settings-rpc'
import { useTranslate } from '@/i18n/use-translate'
import {
  decisionFileName,
  decisionFileText,
  decisionTitle
} from '../../../../shared/agent-memory/agent-memory-project-knowledge'
import type { AgentMemoryTopicFact } from '../../../../shared/agent-memory/agent-memory-topics'
import { memoryChange, useMemoryBusy } from './memory-page-actions'
import {
  type MemoryProjectKnowledgeRpc,
  memoryPageRpc,
  memoryProjectKnowledgeRpc
} from './memory-page-rpc'
import { memoryFactBody } from './memory-page-shelves'

const today = (): string => new Date().toISOString().slice(0, 10)

export function MemorySaveDecisionDialog({
  scopeKey,
  fact,
  onClose,
  onSaved,
  refresh,
  rpc = memoryProjectKnowledgeRpc
}: {
  scopeKey: string
  /** The decision to save; null keeps the dialog closed. */
  fact: AgentMemoryTopicFact | null
  onClose: () => void
  /** The repo path of the new file. */
  onSaved: (path: string) => void
  refresh: () => Promise<void>
  rpc?: MemoryProjectKnowledgeRpc
}): React.JSX.Element {
  const t = useTranslate()
  const ids = useId()
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [forget, setForget] = useState(true)
  const [folder, setFolder] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { busy, run } = useMemoryBusy()
  const date = fact?.date ?? today()

  useEffect(() => {
    if (!fact) {
      return
    }
    const text = memoryFactBody(fact.text, {}).text
    setTitle(decisionTitle(text))
    setBody(text)
    setForget(true)
    setError(null)
    rpc.list(scopeKey).then(
      (listing) =>
        listing.onThisMachine
          ? setFolder(listing.folder)
          : setError(t('fleet.memoryPage.decisionNoRepo', 'This repo is not on this machine.')),
      (caught: unknown) => setError(memoryErrorMessage(caught))
    )
  }, [fact, rpc, scopeKey, t])

  const name = decisionFileName(date, title)
  const path = folder && name ? `${folder}/decisions/${name}` : null
  const save = (): void => {
    if (!fact || !path) {
      return
    }
    void run(async () => {
      const text = decisionFileText({ title: title.trim(), text: body, date, source: fact.source })
      const saved = await memoryChange(
        () => rpc.saveDecision(scopeKey, { title: title.trim(), text, date }),
        async () => undefined
      )
      if (!saved.ok) {
        setError(saved.error)
        return
      }
      // The file holds the decision now; the memory line would only repeat it.
      if (forget) {
        const gone = await memoryChange(() => memoryPageRpc.forget(scopeKey, fact.words), refresh)
        if (!gone.ok) {
          toast.error(gone.error)
        }
      }
      toast(
        t('fleet.memoryPage.decisionSaved', 'Saved {{path}}. It is not committed.', {
          path: saved.value
        })
      )
      onSaved(saved.value)
    })
  }

  return (
    <Dialog open={fact !== null} onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {t('fleet.memoryPage.saveAsDecisionTitle', 'Save as decision file')}
          </DialogTitle>
          <DialogDescription>
            {t(
              'fleet.memoryPage.saveAsDecisionAbout',
              'A new file in the repo’s knowledge base, so the team gets it with the code. Orca writes it and never commits it: you or an agent commit it like any change.'
            )}
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            save()
          }}
        >
          <label htmlFor={`${ids}-title`} className="text-xs font-medium">
            {t('fleet.memoryPage.decisionTitleLabel', 'Title')}
          </label>
          <Input
            id={`${ids}-title`}
            autoFocus
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
          <p className="-mt-1.5 text-xs break-all text-muted-foreground">
            {path ?? t('fleet.memoryPage.decisionNoPath', 'Give it a title to name the file.')}
          </p>
          <label htmlFor={`${ids}-body`} className="text-xs font-medium">
            {t('fleet.memoryPage.decisionBodyLabel', 'Decision')}
          </label>
          <Textarea
            id={`${ids}-body`}
            variant="code"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            className="min-h-32"
          />
          <label className="flex items-center gap-2 text-[13px]">
            <Checkbox checked={forget} onCheckedChange={(on) => setForget(on === true)} />
            {t(
              'fleet.memoryPage.decisionForget',
              'Remove it from project memory once the file is saved'
            )}
          </label>
          {error ? (
            <p role="alert" className="text-[13px] text-destructive">
              {error}
            </p>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="ghost" disabled={busy} onClick={onClose}>
              {t('fleet.memoryPage.cancel', 'Cancel')}
            </Button>
            <Button type="submit" disabled={busy || !path || body.trim() === ''}>
              {t('fleet.memoryPage.saveFile', 'Save file')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
