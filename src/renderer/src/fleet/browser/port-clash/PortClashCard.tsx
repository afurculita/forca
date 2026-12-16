import { useState } from 'react'
import { ArrowRight, Play, Square, TriangleAlert, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { canStopWorkspacePort } from '@/lib/workspace-ports/workspace-port-actions'
import { activateAndRevealWorktree } from '@/lib/workspace/activation/worktree-activation'
import type { PortHolder } from './port-clash-model'
import { runAgainOnPort, stopHolderAndRetry } from './port-clash-actions'

export type PortClashCardProps = {
  ptyId: string
  port: number
  /** The workspace whose server failed. */
  workspaceName: string
  holder: PortHolder
  freePort: number | null
  onDismiss: () => void
}

/**
 * Forca fork (LOCAL-260): a card in the corner when a terminal's server fails because its port
 * is taken. Says who holds it, and offers the next free port, stopping the holder, or going to
 * the holder's workspace.
 */
export function PortClashCard({
  ptyId,
  port,
  workspaceName,
  holder,
  freePort,
  onDismiss
}: PortClashCardProps): React.JSX.Element {
  const t = useTranslate()
  const [busy, setBusy] = useState(false)
  const stoppable = holder.kind === 'workspace' && canStopWorkspacePort(holder.port)
  const who =
    holder.kind === 'workspace'
      ? holder.sameWorkspace
        ? t('fleet.portClash.heldBySame', 'An older server in this workspace holds it.')
        : t('fleet.portClash.heldByWorkspace', 'The server in {{workspace}} holds it.', {
            workspace: holder.name
          })
      : holder.kind === 'other'
        ? t('fleet.portClash.heldByProgram', 'Another program ({{name}}) holds it.', {
            name: holder.processName ?? t('fleet.portClash.unknownProgram', 'unknown')
          })
        : t('fleet.portClash.heldByUnknown', 'Something outside the workspaces holds it.')

  const runOnFreePort = async (next: number): Promise<void> => {
    setBusy(true)
    const result = await runAgainOnPort(ptyId, next)
    setBusy(false)
    if (result === 'busy') {
      toast.error(
        t('fleet.portClash.terminalBusy', 'Its terminal still runs something. Stop that first.')
      )
      return
    }
    toast.success(
      t('fleet.portClash.runningOn', 'Running it again on :{{port}} (PORT={{port}}).', {
        port: next
      })
    )
    onDismiss()
  }

  const stopAndRetry = async (): Promise<void> => {
    if (holder.kind !== 'workspace') {
      return
    }
    setBusy(true)
    const result = await stopHolderAndRetry(holder.port, ptyId)
    setBusy(false)
    if (result !== 'failed') {
      onDismiss()
    }
  }

  return (
    <div
      data-toast-card
      data-forca-port-clash=""
      role="alert"
      className="ml-auto w-[min(360px,calc(100vw-96px))] max-w-full rounded-lg border border-(--notice-border) bg-popover px-4 py-3 text-sm leading-5 text-popover-foreground shadow-notice"
    >
      <div className="flex min-w-0 items-start gap-2">
        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-status-warning-text" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="font-semibold [overflow-wrap:anywhere]">
            {t('fleet.portClash.title', 'Port {{port}} is taken', { port })}
          </p>
          <p className="text-popover-foreground/80 [overflow-wrap:anywhere]">
            {t('fleet.portClash.failed', 'The server in {{workspace}} could not start.', {
              workspace: workspaceName
            })}{' '}
            {who}
          </p>
        </div>
        <button
          type="button"
          aria-label={t('fleet.portClash.dismiss', 'Dismiss')}
          className="grid size-[22px] shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          onClick={onDismiss}
        >
          <X className="size-3.5" aria-hidden />
        </button>
      </div>
      <div className="mt-2.5 flex flex-wrap gap-1.5 pl-6">
        {freePort !== null ? (
          <Button
            type="button"
            size="sm"
            disabled={busy}
            onClick={() => void runOnFreePort(freePort)}
          >
            <Play />
            {t('fleet.portClash.runOn', 'Run on :{{port}}', { port: freePort })}
          </Button>
        ) : null}
        {stoppable ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => void stopAndRetry()}
          >
            <Square />
            {t('fleet.portClash.stopAndRetry', 'Stop it and retry')}
          </Button>
        ) : null}
        {holder.kind === 'workspace' && !holder.sameWorkspace ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              activateAndRevealWorktree(holder.worktreeId)
              onDismiss()
            }}
          >
            {t('fleet.portClash.goTo', 'Go to {{workspace}}', { workspace: holder.name })}
            <ArrowRight />
          </Button>
        ) : null}
      </div>
    </div>
  )
}
