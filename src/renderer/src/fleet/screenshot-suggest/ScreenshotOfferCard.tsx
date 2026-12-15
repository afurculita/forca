import { ImageIcon, Lightbulb, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { FleetScreenshotEvent } from '../../../../shared/fleet/screenshot-suggest'
import {
  approveScreenshots,
  dismissAllScreenshots,
  dismissScreenshot
} from './screenshot-suggest-store'

function fileName(path: string): string {
  return path.split('/').pop() ?? path
}

/** Forca fork: a suggestion to add the screenshots you just took to your next message. */
export function ScreenshotOfferCard({
  shots,
  className
}: {
  shots: readonly FleetScreenshotEvent[]
  className?: string
}): React.JSX.Element {
  const t = useTranslate()
  const many = shots.length > 1
  return (
    <div
      data-fleet-screenshot-suggestion=""
      role="group"
      aria-label={t('fleet.screenshotSuggest.label', 'Suggestion: add your screenshot')}
      className={cn(
        'rounded-lg border border-dashed border-border bg-card px-3 py-2.5 text-[12.5px] text-card-foreground',
        className
      )}
    >
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        <Lightbulb className="size-3.5" aria-hidden />
        {t('fleet.screenshotSuggest.kind', 'Suggestion')}
      </div>
      <div className="mt-1 font-medium">
        {many
          ? t(
              'fleet.screenshotSuggest.promptMany',
              'You took {{count}} screenshots. Add them to your next message?',
              { count: shots.length }
            )
          : t(
              'fleet.screenshotSuggest.promptOne',
              'You took a screenshot. Add it to your next message?'
            )}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {shots.map((shot) => (
          <figure key={shot.path} className="group relative m-0" title={shot.path}>
            {shot.thumbnail ? (
              <img
                src={shot.thumbnail}
                alt={fileName(shot.path)}
                className="h-20 max-w-48 rounded-md border border-border object-cover"
              />
            ) : (
              <div className="flex h-20 w-28 items-center justify-center rounded-md border border-border bg-muted">
                <ImageIcon className="size-5 text-muted-foreground" aria-hidden />
              </div>
            )}
            {many ? (
              <span className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100">
                <Button
                  size="icon-xs-round"
                  variant="outline"
                  aria-label={t('fleet.screenshotSuggest.removeOne', 'Leave out {{name}}', {
                    name: fileName(shot.path)
                  })}
                  onClick={() => dismissScreenshot(shot.path)}
                >
                  <X />
                </Button>
              </span>
            ) : null}
          </figure>
        ))}
      </div>
      {many ? null : (
        <div className="mt-1.5 truncate text-[11px] text-muted-foreground">
          {fileName(shots[0]?.path ?? '')}
        </div>
      )}
      <div className="mt-2.5 flex items-center justify-end gap-2">
        <Button size="xs" variant="ghost" onClick={dismissAllScreenshots}>
          {t('fleet.screenshotSuggest.dismiss', 'Not now')}
        </Button>
        <Button size="xs" onClick={approveScreenshots}>
          <Plus />
          {t('fleet.screenshotSuggest.approve', 'Add to message')}
        </Button>
      </div>
    </div>
  )
}
