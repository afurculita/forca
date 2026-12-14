// Forca fork: the recap's footer: which model writes the summary, its age, Refresh and Copy.
import type React from 'react'
import { Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { useTranslate } from '@/i18n/use-translate'
import {
  isSessionRecapModel,
  SESSION_RECAP_MODELS,
  type SessionRecapModel,
  type SessionRecapSummary
} from '../../../../shared/fleet/session-recap/session-recap-types'
import { useSessionRecapAge } from './SessionRecapParts'

export type SessionRecapFooterProps = {
  summary: SessionRecapSummary | null
  model: SessionRecapModel | null
  setModel: (model: SessionRecapModel) => void
  writing: boolean
  error: string | null
  refresh: (force?: boolean) => void
  markdown: () => string
  /** Opens the full recap panel; absent inside the panel itself. */
  onOpenPanel?: () => void
}

export function SessionRecapFooter(props: SessionRecapFooterProps): React.JSX.Element {
  const t = useTranslate()
  const age = useSessionRecapAge()
  const labels: Record<SessionRecapModel, string> = {
    haiku: t('fleet.sessionRecap.modelHaiku', 'Haiku (fast)'),
    sonnet: t('fleet.sessionRecap.modelSonnet', 'Sonnet'),
    opus: t('fleet.sessionRecap.modelOpus', 'Opus'),
    off: t('fleet.sessionRecap.modelOff', 'Off (facts only)')
  }
  const copy = (): void => {
    void navigator.clipboard
      .writeText(props.markdown())
      .then(() => toast.success(t('fleet.sessionRecap.copied', 'Recap copied as Markdown')))
  }
  const status = props.writing
    ? t('fleet.sessionRecap.writing', 'Writing summary…')
    : props.summary
      ? t('fleet.sessionRecap.updated', 'Updated {{age}}', { age: age(props.summary.at) })
      : null
  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-muted-foreground">
      <span className="inline-flex items-center gap-1">
        <Sparkles className="size-3" />
        {t('fleet.sessionRecap.summaryBy', 'Summary by')}
        <Select
          value={props.model ?? undefined}
          onValueChange={(value) => isSessionRecapModel(value) && props.setModel(value)}
        >
          <SelectTrigger size="xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SESSION_RECAP_MODELS.map((model) => (
              <SelectItem key={model} value={model}>
                {labels[model]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </span>
      {status ? <span>{status}</span> : null}
      {props.model !== 'off' ? (
        <Button
          variant="link"
          size="inlineText"

          disabled={props.writing}
          onClick={() => props.refresh(true)}
        >
          {props.summary
            ? t('fleet.sessionRecap.refresh', 'Refresh')
            : t('fleet.sessionRecap.write', 'Write summary')}
        </Button>
      ) : null}
      {props.onOpenPanel ? (
        <Button variant="link" size="inlineText" onClick={props.onOpenPanel}>
          {t('fleet.sessionRecap.openPanel', 'Open full recap')}
        </Button>
      ) : null}
      <Button variant="link" size="inlineText" onClick={copy}>
        {t('fleet.sessionRecap.copy', 'Copy as Markdown')}
      </Button>
      {props.error ? (
        <span className="w-full text-destructive" title={props.error}>
          {t('fleet.sessionRecap.failed', 'Summary failed: {{error}}', { error: props.error })}
        </span>
      ) : null}
    </div>
  )
}
