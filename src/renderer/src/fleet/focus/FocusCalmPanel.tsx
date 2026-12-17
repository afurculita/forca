// Forca fork: the calm pages list in the Focus popover (fleet/plans/focus-tools.md, step 3): one
// switch per site. YouTube's is the same switch as Settings › Video › Focus.
import { ArrowLeft } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { Switch } from '@/components/ui/switch'
import { CALM_SITES } from '../../../../shared/fleet/focus/calm-rules'
import { setCalmSite, useCalmSwitches } from './calm-store'

export function FocusCalmPanel({ onBack }: { onBack?: () => void }): React.JSX.Element {
  const t = useTranslate()
  const switches = useCalmSwitches()
  return (
    <div className="flex flex-col gap-2.5" data-forca-calm-panel="">
      <div className="flex items-center gap-1.5">
        {onBack ? (
          <button
            type="button"
            className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            onClick={onBack}
            aria-label={t('fleet.focus.back', 'Back')}
            data-forca-calm-back=""
          >
            <ArrowLeft size={13} />
          </button>
        ) : null}
        <span className="text-[12.5px] font-semibold">
          {t('fleet.focus.calmTitle', 'Calm pages')}
        </span>
      </div>
      <p className="text-[11.5px] text-muted-foreground">
        {t(
          'fleet.focus.calmAbout',
          'Feeds become one search box, and suggestions are hidden. Works all day, not only in a session.'
        )}
      </p>
      <div className="flex flex-col gap-1.5">
        {CALM_SITES.map((site) => (
          <label
            key={site.id}
            className="flex items-center justify-between gap-2 text-[12px]"
            data-forca-calm-site={site.id}
          >
            <span>{site.name}</span>
            <Switch
              size="compact"
              checked={switches[site.id]}
              onCheckedChange={(on) => setCalmSite(site.id, on)}
              data-forca-calm-switch={site.id}
            />
          </label>
        ))}
      </div>
    </div>
  )
}
