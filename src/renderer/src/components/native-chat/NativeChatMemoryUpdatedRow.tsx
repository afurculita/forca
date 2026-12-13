import { useState } from 'react'
import { useChatMemberReason } from '@/lib/bots/use-bot-member-limit'
import { useTranslate } from '@/i18n/use-translate'
import { Brain } from 'lucide-react'
import { toast } from 'sonner'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { openMemorySettings } from '@/components/settings/memory/memory-settings-open'
import { useNativeChatVisualOwner } from '@/lib/agent-session/tab-identity/native-chat-visual-owner'
import { openBotSettings } from '@/lib/bots/settings/bot-settings-open'
import {
  BOT_MEMORY_UPDATED_COPY as COPY,
  botMemoryUpdatedRows,
  botMemoryUpdatedSummary,
  type BotMemoryUpdatedNote,
  type BotMemoryUpdatedRow
} from '#shared/bots/soul-memory/bot-memory-updated-note'
import { NativeChatEventRow } from './messages/events/NativeChatEventRow'

function ReceiptRow({ row }: { row: BotMemoryUpdatedRow }): React.JSX.Element {
  const t = useTranslate()
  const label = <span className="mr-2 text-xs text-chat-foreground-faint">{rowLabel(row, t)}</span>
  if (row.change === 'removed') {
    return (
      <p>
        {label}
        <s>{row.text}</s>
      </p>
    )
  }
  return (
    <p>
      {label}
      {row.change === 'noteChanged' ? (
        <span className="font-mono text-xs">{row.text}</span>
      ) : (
        row.text
      )}
    </p>
  )
}

const LINK =
  'rounded-md text-xs text-chat-foreground-faint underline underline-offset-2 hover:text-chat-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:no-underline disabled:opacity-60'

/** The shared agent memory's actions: Undo on the chat's host, and its Settings page. */
function SharedMemoryActions({
  shared
}: {
  shared: NonNullable<BotMemoryUpdatedNote['shared']>
}): React.JSX.Element {
  const t = useTranslate()
  const target = useNativeChatVisualOwner()?.target ?? null
  const [busy, setBusy] = useState(false)
  const undo = (): void => {
    if (!target) {
      return
    }
    setBusy(true)
    callRuntimeRpc(target, 'memory.undo', { id: shared.historyId })
      .catch((error: unknown) => {
        toast.error(error instanceof Error ? error.message : String(error))
      })
      .finally(() => setBusy(false))
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-xs text-chat-foreground-faint">
        {t('components.native-chat.memoryUpdated.sharedScope', 'Shared memory · {{scope}}', {
          scope: shared.scope
        })}
      </span>
      {shared.undone ? (
        <span className="text-xs text-chat-foreground-faint">
          {t('components.native-chat.memoryUpdated.undone', 'Undone')}
        </span>
      ) : (
        <button type="button" disabled={busy || !target} onClick={undo} className={LINK}>
          {t('components.native-chat.memoryUpdated.undo', 'Undo')}
        </button>
      )}
      <button type="button" onClick={() => openMemorySettings()} className={LINK}>
        {t('components.native-chat.memoryUpdated.openMemory', COPY.openMemory)}
      </button>
    </div>
  )
}

function rowLabel(row: BotMemoryUpdatedRow, t: ReturnType<typeof useTranslate>): string {
  switch (row.change) {
    case 'added':
      return t('components.native-chat.memoryUpdated.added', COPY.added)
    case 'removed':
      return t('components.native-chat.memoryUpdated.removed', COPY.removed)
    case 'noteChanged':
      return t('components.native-chat.memoryUpdated.noteChanged', COPY.noteChanged)
  }
}

export function NativeChatMemoryUpdatedRow({
  note
}: {
  note: BotMemoryUpdatedNote
}): React.JSX.Element {
  const t = useTranslate()
  const summary = botMemoryUpdatedSummary(note, t)
  const memberReason = useChatMemberReason()
  return (
    <NativeChatEventRow
      icon={<Brain aria-hidden className="size-3.5" />}
      label={summary}
      clampDetails={false}
      hoverFill={false}
      details={
        <div className="space-y-2">
          {botMemoryUpdatedRows(note).map((row) => (
            <ReceiptRow key={`${row.change}:${row.key}`} row={row} />
          ))}
          {note.otherChanges > 0 ? (
            <p>{t('components.native-chat.memoryUpdated.indexChanged', COPY.indexChanged)}</p>
          ) : null}
          {memberReason ? null : note.shared ? (
            <SharedMemoryActions shared={note.shared} />
          ) : (
            <button
              type="button"
              onClick={() => openBotSettings(note.botId, 'memory')}
              className={LINK}
            >
              {t('components.native-chat.memoryUpdated.openMemory', COPY.openMemory)}
            </button>
          )}
        </div>
      }
    >
      {summary}
    </NativeChatEventRow>
  )
}
