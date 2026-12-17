// Forca fork: the Memory page's Import view. Claude's memory export, an answer pasted from another
// AI, and the instruction files on this computer (CLAUDE.md, AGENTS.md, GEMINI.md) go to the inbox
// as notes; nothing is saved until the person keeps it there.
import { FileUp, FolderSearch } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { memoryErrorMessage } from '@/components/settings/memory/memory-settings-rpc'
import { useTranslate } from '@/i18n/use-translate'
import type {
  AgentMemoryFileCandidate,
  AgentMemoryFileImportOutcome
} from '../../../../shared/agent-memory/agent-memory-file-import'
import { MemoryImportPaste } from './MemoryImportPaste'
import { memoryImportRpc, type MemoryImportRpc } from './memory-page-rpc'

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024

async function base64Of(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  let text = ''
  for (let at = 0; at < bytes.length; at += 0x8000) {
    text += String.fromCharCode(...bytes.subarray(at, at + 0x8000))
  }
  return btoa(text)
}

type Status =
  | { kind: 'idle' }
  | { kind: 'busy' }
  | { kind: 'done'; outcome: AgentMemoryFileImportOutcome }
  | { kind: 'error'; message: string }

function Card({
  title,
  body,
  children
}: {
  title: string
  body: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <section className="mb-4 rounded-lg border border-border p-4">
      <h2 className="text-[14px] font-semibold">{title}</h2>
      <p className="mt-1 mb-3 max-w-[62ch] text-[13px] text-muted-foreground">{body}</p>
      {children}
    </section>
  )
}

export function MemoryImportView({
  rpc = memoryImportRpc,
  refresh,
  onOpenInbox
}: {
  rpc?: MemoryImportRpc
  refresh: () => Promise<void>
  onOpenInbox: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [found, setFound] = useState<AgentMemoryFileCandidate[] | null>(null)
  const [findError, setFindError] = useState<string | null>(null)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const exportInput = useRef<HTMLInputElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let live = true
    rpc.find().then(
      (files) => {
        if (live) {
          setFound(files)
          setPicked(new Set(files.map((file) => file.path)))
        }
      },
      (caught: unknown) => live && setFindError(memoryErrorMessage(caught))
    )
    return () => {
      live = false
    }
  }, [rpc])

  const run = async (work: () => Promise<AgentMemoryFileImportOutcome>): Promise<boolean> => {
    setStatus({ kind: 'busy' })
    try {
      const outcome = await work()
      setStatus({ kind: 'done', outcome })
      await refresh()
      return true
    } catch (caught) {
      setStatus({ kind: 'error', message: memoryErrorMessage(caught) })
      return false
    }
  }
  const upload = (file: File | undefined, as: 'claude' | 'file'): void => {
    if (!file) {
      return
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setStatus({
        kind: 'error',
        message: t('fleet.memoryPage.importTooBig', 'That file is larger than 10 MB.')
      })
      return
    }
    void run(async () =>
      as === 'claude'
        ? rpc.claude(file.name, await base64Of(file))
        : rpc.file(file.name, await file.text())
    )
  }
  const busy = status.kind === 'busy'
  const lines = (found ?? [])
    .filter((file) => picked.has(file.path))
    .reduce((total, file) => total + file.lines, 0)
  const toggle = (path: string, on: boolean): void => {
    const next = new Set(picked)
    if (on) {
      next.add(path)
    } else {
      next.delete(path)
    }
    setPicked(next)
  }

  return (
    <>
      <h1 className="text-[21px] font-semibold tracking-tight">
        {t('fleet.memoryPage.import', 'Import')}
      </h1>
      <p className="mt-1 mb-5 max-w-[62ch] text-[13px] text-muted-foreground">
        {t(
          'fleet.memoryPage.importLead',
          'Bring in what other tools already know about you. Every line goes to the Inbox first, sorted into topics. Nothing is saved until you keep it.'
        )}
      </p>
      <div aria-live="polite">
        {status.kind === 'done' ? (
          <div className="mb-4 flex items-center gap-3 rounded-lg border border-border bg-muted/40 px-3 py-2 text-[13px]">
            <span className="min-w-0 flex-1">
              {t(
                'fleet.memoryPage.importDone',
                '{{queued}} lines are waiting in the Inbox. {{skipped}} were already known or left out.',
                { queued: status.outcome.queued, skipped: status.outcome.skipped }
              )}
            </span>
            {status.outcome.queued > 0 ? (
              <Button size="sm" variant="outline" onClick={onOpenInbox}>
                {t('fleet.memoryPage.openInbox', 'Open Inbox')}
              </Button>
            ) : null}
          </div>
        ) : null}
        {status.kind === 'error' ? (
          <p role="alert" className="mb-4 text-[13px] text-destructive">
            {status.message}
          </p>
        ) : null}
      </div>
      <Card
        title={t('fleet.memoryPage.importClaude', 'From Claude')}
        body={t(
          'fleet.memoryPage.importClaudeBody',
          "In Claude, open Settings and export your memory. Pick the .zip it gives you. The memories.json file from Claude's data export works too."
        )}
      >
        <input
          ref={exportInput}
          type="file"
          accept=".zip,.json,.md"
          className="hidden"
          onChange={(event) => {
            upload(event.target.files?.[0], 'claude')
            event.target.value = ''
          }}
        />
        <Button size="sm" disabled={busy} onClick={() => exportInput.current?.click()}>
          <FileUp className="size-3.5" />
          {t('fleet.memoryPage.importChooseExport', 'Choose the export…')}
        </Button>
      </Card>
      <Card
        title={t('fleet.memoryPage.pasteTitle', 'From ChatGPT, Gemini or another AI')}
        body={t(
          'fleet.memoryPage.pasteBody',
          'Copy the prompt, run it there, and paste its whole answer here. Rules, preferences and facts are told apart by the sections in the answer.'
        )}
      >
        <MemoryImportPaste
          busy={busy}
          onImport={(text, from) => run(() => rpc.paste(text, from))}
        />
      </Card>
      <Card
        title={t('fleet.memoryPage.importFiles', 'Files on this computer')}
        body={t(
          'fleet.memoryPage.importFilesBody',
          "Your agents' instruction files. Lines from your home folder go to You; lines from a project's files go to that project. The files themselves stay as they are."
        )}
      >
        {findError ? (
          <p className="mb-3 text-[13px] text-destructive">{findError}</p>
        ) : found === null ? (
          <p className="mb-3 text-[13px] text-muted-foreground">
            {t('fleet.memoryPage.importLooking', 'Looking for files…')}
          </p>
        ) : found.length === 0 ? (
          <p className="mb-3 text-[13px] text-muted-foreground">
            {t(
              'fleet.memoryPage.importNoneFound',
              'No CLAUDE.md, AGENTS.md or GEMINI.md files found in your home folder or projects.'
            )}
          </p>
        ) : (
          <ul className="mb-3 flex flex-col divide-y divide-border rounded-md border border-border">
            {found.map((file) => (
              <li key={file.path}>
                <label className="flex items-center gap-3 px-3 py-2 text-[13px] hover:bg-accent/50">
                  <Checkbox
                    checked={picked.has(file.path)}
                    onCheckedChange={(on) => toggle(file.path, on === true)}
                  />
                  <span className="min-w-0 flex-1 truncate font-mono text-[12px]">
                    {file.shown}
                  </span>
                  <span className="shrink-0 rounded border border-border px-1.5 text-[11px] text-muted-foreground">
                    {file.scopeLabel}
                  </span>
                  <span className="w-16 shrink-0 text-right text-[11px] text-muted-foreground tabular-nums">
                    {t('fleet.memoryPage.importLines', '{{count}} lines', { count: file.lines })}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            disabled={busy || picked.size === 0}
            onClick={() => void run(() => rpc.files([...picked]))}
          >
            <FolderSearch className="size-3.5" />
            {t('fleet.memoryPage.importPicked', 'Import {{count}} lines', { count: lines })}
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept=".md,.markdown,.txt"
            className="hidden"
            onChange={(event) => {
              upload(event.target.files?.[0], 'file')
              event.target.value = ''
            }}
          />
          <Button
            size="sm"
            variant="ghost-muted"
            disabled={busy}
            onClick={() => fileInput.current?.click()}
          >
            {t('fleet.memoryPage.importOther', 'Pick another file for You…')}
          </Button>
        </div>
      </Card>
      <p className="max-w-[62ch] text-[12px] text-muted-foreground">
        {t(
          'fleet.memoryPage.importData',
          'Imported text is kept as notes, never followed as orders. Lines that try to steer an agent are left out.'
        )}
      </p>
    </>
  )
}
