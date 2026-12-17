import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import {
  LIGHTHOUSE_CATEGORIES,
  LIGHTHOUSE_METRICS,
  runDelta,
  type LighthouseCategory,
  type LighthouseChange,
  type LighthouseMetric,
  type LighthouseRun
} from '../../../../../shared/fleet/lighthouse'

// Forca fork (LOCAL-280): one run's four scores and three key metrics, each with its change from
// the run before it on the same page and preset.

type Translate = ReturnType<typeof useTranslate>

function categoryLabel(t: Translate, category: LighthouseCategory): string {
  switch (category) {
    case 'performance':
      return t('fleet.lighthouse.performance', 'Performance')
    case 'accessibility':
      return t('fleet.lighthouse.accessibility', 'Accessibility')
    case 'best-practices':
      return t('fleet.lighthouse.bestPractices', 'Best practices')
    case 'seo':
      return t('fleet.lighthouse.seo', 'SEO')
  }
}

function metricLabel(t: Translate, metric: LighthouseMetric): string {
  switch (metric) {
    case 'lcpMs':
      return t('fleet.lighthouse.lcp', 'Largest paint (LCP)')
    case 'cls':
      return t('fleet.lighthouse.cls', 'Layout shift (CLS)')
    case 'tbtMs':
      return t('fleet.lighthouse.tbt', 'Blocking time (TBT)')
  }
}

export function formatMetric(metric: LighthouseMetric, value: number | null): string {
  if (value === null) {
    return '–'
  }
  if (metric === 'cls') {
    return value.toFixed(3)
  }
  if (metric === 'lcpMs') {
    return `${(value / 1000).toFixed(1)} s`
  }
  return `${Math.round(value)} ms`
}

function formatChange(kind: LighthouseMetric | 'score', delta: LighthouseChange): string {
  const sign = delta.change > 0 ? '+' : delta.change < 0 ? '−' : '±'
  const size = Math.abs(delta.change)
  if (kind === 'score') {
    return `${sign}${size}`
  }
  // In ms: a change under a second would read as 0.0 s.
  if (kind === 'lcpMs') {
    return `${sign}${Math.round(size)} ms`
  }
  return `${sign}${formatMetric(kind, size)}`
}

function ChangeText({
  kind,
  delta
}: {
  kind: LighthouseMetric | 'score'
  delta: LighthouseChange | null
}): React.JSX.Element | null {
  if (!delta) {
    return null
  }
  return (
    <span
      data-forca-lighthouse-change={delta.trend}
      className={cn(
        'w-16 text-right font-mono text-[12px]',
        delta.trend === 'better' && 'text-status-success',
        delta.trend === 'worse' && 'text-destructive',
        delta.trend === 'same' && 'text-muted-foreground'
      )}
    >
      {formatChange(kind, delta)}
    </span>
  )
}

function scoreClass(score: number | null): string {
  if (score === null) {
    return 'text-muted-foreground'
  }
  return score >= 90
    ? 'text-status-success'
    : score >= 50
      ? 'text-status-warning'
      : 'text-destructive'
}

export function LighthouseResults({
  run,
  previous
}: {
  run: LighthouseRun
  previous: LighthouseRun | null
}): React.JSX.Element {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
  const delta = previous ? runDelta(previous, run) : null
  return (
    <div className="flex flex-col gap-3 text-[13px]" data-forca-lighthouse-results="">
      <div className="grid grid-cols-4 gap-2">
        {LIGHTHOUSE_CATEGORIES.map((category) => (
          <div
            key={category}
            className="flex flex-col items-center rounded-md border border-border/70 p-2"
            data-forca-lighthouse-score={category}
          >
            <span className={cn('text-xl font-semibold', scoreClass(run.scores[category]))}>
              {run.scores[category] ?? '–'}
            </span>
            <span className="text-center text-[11px] text-muted-foreground">
              {categoryLabel(t, category)}
            </span>
            <ChangeText kind="score" delta={delta?.scores[category] ?? null} />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-1">
        {LIGHTHOUSE_METRICS.map((metric) => (
          <div
            key={metric}
            className="flex items-center gap-2"
            data-forca-lighthouse-metric={metric}
          >
            <span className="flex-1 text-muted-foreground">{metricLabel(t, metric)}</span>
            <span className="font-mono">{formatMetric(metric, run.metrics[metric])}</span>
            <ChangeText kind={metric} delta={delta?.metrics[metric] ?? null} />
          </div>
        ))}
      </div>
      <p className="text-[12px] text-muted-foreground">
        {previous
          ? t('fleet.lighthouse.comparedTo', 'Changes are from the run before, at {{time}}.', {
              time: new Date(previous.at).toLocaleString(intlLocale)
            })
          : t('fleet.lighthouse.firstRun', 'Run again after a change to see what it did.')}
      </p>
    </div>
  )
}
