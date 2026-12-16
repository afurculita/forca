import { useState } from 'react'
import { LoaderCircle, Play } from 'lucide-react'
import { BrowserNewTabRow } from '@/components/browser-pane/new-tab/browser-new-tab-row'
import { useTranslate } from '@/i18n/use-translate'
import { browserUrlForPort } from '@/lib/workspace-ports/workspace-port-urls'
import { startDevServer } from './dev-start-actions'
import { useDevServerPlan, type DevServerPlan } from './use-dev-server-plan'

type Phase = 'idle' | 'starting' | 'waiting' | 'timed-out' | 'failed'

/** `pnpm dev · from package.json · opens :5173`, or how the start is going. */
function useDetail(plan: DevServerPlan, phase: Phase): string {
  const t = useTranslate()
  if (phase === 'starting' || phase === 'waiting') {
    return t(
      'fleet.devStart.waiting',
      'Running {{command}} in a terminal there. This tab opens the page when it answers.',
      { command: plan.entry.command }
    )
  }
  if (phase === 'timed-out') {
    return t('fleet.devStart.timedOut', 'No server showed up yet. Look at its terminal.')
  }
  if (phase === 'failed') {
    return t('fleet.devStart.failed', 'It could not start here.')
  }
  const from =
    plan.source === 'remembered'
      ? t('fleet.devStart.fromLastRun', 'what ran here last')
      : t('fleet.devStart.fromFile', 'from {{file}}', { file: plan.source })
  return plan.port
    ? t('fleet.devStart.detailWithPort', '{{command}} · {{from}} · opens :{{port}}', {
        command: plan.entry.command,
        from,
        port: plan.port
      })
    : t('fleet.devStart.detail', '{{command}} · {{from}}', { command: plan.entry.command, from })
}

function StartRow({
  plan,
  onOpenUrl
}: {
  plan: DevServerPlan
  onOpenUrl: (url: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [phase, setPhase] = useState<Phase>('idle')
  const detail = useDetail(plan, phase)
  const start = async (): Promise<void> => {
    if (phase === 'starting' || phase === 'waiting') {
      return
    }
    setPhase('starting')
    // Not cancelled when this row goes: the scan listing the server removes it. `onOpenUrl` checks
    // that the page still shows.
    const started = await startDevServer(plan)
    if (started.result === 'failed') {
      setPhase('failed')
      return
    }
    setPhase('waiting')
    const port = await started.ready
    if (port) {
      onOpenUrl(browserUrlForPort(port))
    } else {
      setPhase('timed-out')
    }
  }
  const busy = phase === 'starting' || phase === 'waiting'
  return (
    <div data-forca-start-dev-server="">
      <BrowserNewTabRow
        icon={
          busy ? (
            <LoaderCircle className="size-5 animate-spin text-muted-foreground motion-reduce:animate-none" />
          ) : (
            <Play className="size-5 text-muted-foreground" />
          )
        }
        title={t('fleet.devStart.title', 'Start dev server')}
        detail={detail}
        onOpen={() => void start()}
      />
    </div>
  )
}

/**
 * Forca fork (LOCAL-261): on the New Tab page of a workspace with no server running, a row that
 * starts its dev server in a background terminal and opens the page here once it answers.
 */
export function StartDevServerRow({
  worktree,
  onOpenUrl,
  fallback = null
}: {
  worktree: { id: string; path: string; name: string }
  onOpenUrl: (url: string) => void
  /** Shown when no start command is known. */
  fallback?: React.ReactNode
}): React.ReactNode {
  const plan = useDevServerPlan(worktree)
  return plan ? <StartRow plan={plan} onOpenUrl={onOpenUrl} /> : fallback
}
