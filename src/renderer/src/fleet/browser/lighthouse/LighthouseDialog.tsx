import { Gauge } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { LighthousePreset } from '../../../../../shared/fleet/lighthouse'
import { LighthouseResults } from './LighthouseResults'
import {
  closeLighthouse,
  openLighthouse,
  openLighthouseReport,
  setLighthousePreset,
  startLighthouse,
  stopLighthouse,
  useLighthouse,
  type LighthouseView
} from './lighthouse-store'

// Forca fork (LOCAL-280): "Lighthouse…" on the dev badge. Runs Lighthouse in a separate headless
// Chrome (the tab is not touched) and shows the scores with their change since the last run.

export function LighthouseMenuItem(props: {
  browserPageId: string
  worktreeId: string
  url: string
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <DropdownMenuItem
      data-forca-lighthouse=""
      onSelect={() => openLighthouse(props.browserPageId, props.worktreeId, props.url)}
    >
      <Gauge />
      {t('fleet.lighthouse.menu', 'Lighthouse…')}
    </DropdownMenuItem>
  )
}

function ErrorText({
  view
}: {
  view: Extract<LighthouseView, { kind: 'error' }>
}): React.JSX.Element {
  const t = useTranslate()
  const text =
    view.reason === 'no-chrome'
      ? t(
          'fleet.lighthouse.noChrome',
          'Lighthouse needs Google Chrome, and it is not installed. Install Google Chrome, then run again.'
        )
      : view.reason === 'cancelled'
        ? t('fleet.lighthouse.cancelled', 'Stopped.')
        : view.reason === 'busy'
          ? t('fleet.lighthouse.busy', 'Another Lighthouse run is still going. Wait for it to end.')
          : view.reason === 'not-local'
            ? t(
                'fleet.lighthouse.notLocal',
                'Lighthouse runs only on pages served from this computer.'
              )
            : t('fleet.lighthouse.failed', 'Lighthouse did not finish: {{message}}', {
                message: view.message || t('fleet.lighthouse.unknown', 'unknown error')
              })
  return (
    <p
      data-forca-lighthouse-error={view.reason}
      className="rounded-md border border-status-warning-border bg-status-warning-background p-3 text-[13px] text-status-warning-text"
    >
      {text}
    </p>
  )
}

function PresetSwitch({ disabled }: { disabled: boolean }): React.JSX.Element {
  const t = useTranslate()
  const preset = useLighthouse((state) => state.preset)
  const options: [LighthousePreset, string][] = [
    ['mobile', t('fleet.lighthouse.mobile', 'Mobile')],
    ['desktop', t('fleet.lighthouse.desktop', 'Desktop')]
  ]
  return (
    <div className="flex gap-1" role="radiogroup">
      {options.map(([value, label]) => (
        <Button
          key={value}
          size="sm"
          role="radio"
          aria-checked={preset === value}
          variant={preset === value ? 'secondary' : 'ghost'}
          disabled={disabled}
          className={cn(preset === value && 'font-semibold')}
          onClick={() => setLighthousePreset(value)}
        >
          {label}
        </Button>
      ))}
    </div>
  )
}

/** Sits beside the dev badge, as the badge's menu closes on select. */
export function LighthouseDialog({ browserPageId }: { browserPageId: string }): React.JSX.Element {
  const t = useTranslate()
  const prompt = useLighthouse((state) =>
    state.prompt?.browserPageId === browserPageId ? state.prompt : null
  )
  const runningUrl = useLighthouse((state) => state.runningUrl)
  const view = useLighthouse((state) => state.view)
  const running = runningUrl !== null && runningUrl === prompt?.url
  const otherRunning = runningUrl !== null && !running
  return (
    <Dialog open={prompt !== null} onOpenChange={(open) => !open && closeLighthouse()}>
      <DialogContent className="sm:max-w-md" data-forca-lighthouse-dialog="">
        <DialogHeader>
          <DialogTitle>{t('fleet.lighthouse.title', 'Lighthouse')}</DialogTitle>
          <DialogDescription>
            {t(
              'fleet.lighthouse.description',
              'Runs in a separate headless Chrome without your cookies, so a page behind a sign-in is measured signed out.'
            )}
          </DialogDescription>
        </DialogHeader>
        <PresetSwitch disabled={runningUrl !== null} />
        {running ? (
          <p className="text-[13px] text-muted-foreground" data-forca-lighthouse-running="">
            {t('fleet.lighthouse.running', 'Running Lighthouse. This takes about half a minute…')}
          </p>
        ) : null}
        {!running && view.kind === 'result' ? (
          <LighthouseResults run={view.run} previous={view.previous} />
        ) : null}
        {!running && view.kind === 'error' ? <ErrorText view={view} /> : null}
        <DialogFooter>
          {!running && view.kind === 'result' && view.run.reportPath ? (
            <Button variant="ghost" onClick={() => openLighthouseReport(view.run)}>
              {t('fleet.lighthouse.openReport', 'Open full report')}
            </Button>
          ) : null}
          {running ? (
            <Button variant="outline" onClick={stopLighthouse} data-forca-lighthouse-stop="">
              {t('fleet.lighthouse.stop', 'Stop')}
            </Button>
          ) : (
            <Button
              disabled={otherRunning}
              onClick={() => void startLighthouse()}
              data-forca-lighthouse-run=""
            >
              {view.kind === 'result'
                ? t('fleet.lighthouse.runAgain', 'Run again')
                : t('fleet.lighthouse.run', 'Run Lighthouse')}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
