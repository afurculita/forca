// Forca fork: Import by paste. The person copies Orca's prompt, runs it in ChatGPT, Gemini or
// another AI, and pastes the answer here; its lines go to the Inbox as notes.
import { Copy } from 'lucide-react'
import { useId, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import {
  PASTE_IMPORT_PROMPT,
  type PasteImportSource
} from '../../../../shared/agent-memory/agent-memory-paste-import'

const SOURCES: readonly { id: PasteImportSource; name: string }[] = [
  { id: 'chatgpt', name: 'ChatGPT' },
  { id: 'gemini', name: 'Gemini' },
  { id: 'other', name: '' }
]

export function MemoryImportPaste({
  busy,
  onImport
}: {
  busy: boolean
  /** Resolves true when the lines were queued, so the box can clear. */
  onImport: (text: string, from: PasteImportSource) => Promise<boolean>
}): React.JSX.Element {
  const t = useTranslate()
  const [from, setFrom] = useState<PasteImportSource>('chatgpt')
  const [text, setText] = useState('')
  const boxId = useId()
  const copy = (): void => {
    navigator.clipboard.writeText(PASTE_IMPORT_PROMPT).then(
      () => toast.success(t('fleet.memoryPage.pasteCopied', 'Prompt copied')),
      () => toast.error(t('fleet.memoryPage.pasteCopyFailed', 'Could not copy the prompt'))
    )
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={copy}>
          <Copy className="size-3.5" />
          {t('fleet.memoryPage.pasteCopy', 'Copy the prompt')}
        </Button>
        <details className="text-[12px] text-muted-foreground">
          <summary className="cursor-pointer select-none">
            {t('fleet.memoryPage.pasteSee', 'See the prompt')}
          </summary>
          <pre className="mt-2 max-h-56 max-w-[70ch] overflow-auto rounded-md border border-border bg-muted/40 p-3 font-mono text-[11.5px] whitespace-pre-wrap">
            {PASTE_IMPORT_PROMPT}
          </pre>
        </details>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-muted-foreground">
        <span className="mr-1">{t('fleet.memoryPage.pasteFrom', 'The answer came from')}</span>
        {SOURCES.map((source) => (
          <button
            key={source.id}
            type="button"
            aria-pressed={from === source.id}
            onClick={() => setFrom(source.id)}
            className={cn(
              'rounded-full border border-border px-2.5 py-0.5 hover:bg-accent hover:text-accent-foreground',
              from === source.id && 'border-foreground/40 bg-accent text-foreground'
            )}
          >
            {source.name || t('fleet.memoryPage.pasteOther', 'Another AI')}
          </button>
        ))}
      </div>
      <label htmlFor={boxId} className="sr-only">
        {t('fleet.memoryPage.pasteLabel', 'The answer from the other AI')}
      </label>
      <Textarea
        id={boxId}
        variant="code"
        rows={7}
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={t(
          'fleet.memoryPage.pastePlaceholder',
          'Paste the whole answer here, code block and all.'
        )}
      />
      <div>
        <Button
          size="sm"
          disabled={busy || text.trim() === ''}
          onClick={() =>
            void onImport(text, from).then((queued) => {
              if (queued) {
                setText('')
              }
            })
          }
        >
          {t('fleet.memoryPage.pasteImport', 'Import the answer')}
        </Button>
      </div>
    </div>
  )
}
