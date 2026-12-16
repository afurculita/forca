// Forca fork: the Memory page's add box: one line of text, the kind it is, and (for You) its topic.
import { forwardRef, useState } from 'react'
import { Plus } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { AgentMemoryTopic } from '../../../../shared/agent-memory/agent-memory-topics'
import { memoryChange, refusedMessage } from './memory-page-actions'
import { memoryPageRpc } from './memory-page-rpc'

export type MemoryComposerKind = { id: string; label: string; topic?: string }

export const MemoryComposer = forwardRef<
  HTMLInputElement,
  {
    scopeKey: string
    placeholder: string
    kinds: readonly MemoryComposerKind[]
    kind: string
    onKind: (kind: string) => void
    /** You's topics; the chosen one follows the kind until the person picks another. */
    topics?: readonly AgentMemoryTopic[]
    /** A fixed topic (an open topic's panel): no topic picker. */
    topic?: string
    refresh: () => Promise<void>
  }
>(function MemoryComposer(
  { scopeKey, placeholder, kinds, kind, onKind, topics, topic, refresh },
  ref
) {
  const t = useTranslate()
  const [text, setText] = useState('')
  const [picked, setPicked] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const chosen = topic ?? picked ?? kinds.find((entry) => entry.id === kind)?.topic
  const add = (): void => {
    const fact = text.trim()
    if (!fact) {
      return
    }
    void memoryChange(async () => {
      const result = await memoryPageRpc.add(scopeKey, fact, {
        kind,
        ...(chosen ? { topic: chosen } : {})
      })
      setNote(refusedMessage(result))
      setText('')
      setPicked(null)
    }, refresh)
  }
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-3 py-2 focus-within:border-ring">
        <Plus className="size-4 shrink-0 text-muted-foreground" />
        <input
          ref={ref}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
              add()
            }
          }}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground"
        />
        <div role="radiogroup" className="flex overflow-hidden rounded-md border border-border">
          {kinds.map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="radio"
              aria-checked={kind === entry.id}
              onClick={() => {
                onKind(entry.id)
                setPicked(null)
              }}
              className={cn(
                'px-2 py-0.5 text-[11.5px] text-muted-foreground',
                kind === entry.id && 'bg-accent text-foreground'
              )}
            >
              {entry.label}
            </button>
          ))}
        </div>
        {topics && !topic ? (
          <Select value={chosen ?? ''} onValueChange={setPicked}>
            <SelectTrigger
              size="sm"
              className="w-fit"
              aria-label={t('fleet.memoryPage.topic', 'Topic')}
            >
              <SelectValue placeholder={t('fleet.memoryPage.topic', 'Topic')} />
            </SelectTrigger>
            <SelectContent position="popper" align="end">
              {topics.map((entry) => (
                <SelectItem key={entry.id} value={entry.id}>
                  {entry.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
      </div>
      {note ? <p className="px-1 text-xs text-muted-foreground">{note}</p> : null}
    </div>
  )
})
