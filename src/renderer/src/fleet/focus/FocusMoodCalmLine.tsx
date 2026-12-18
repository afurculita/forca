// Forca fork: under the mood picker on the Focus start card, the sites this mood calms and a Change
// link that opens the mood's own list (fleet/plans/essential-sites.md, step 4).
import { useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { CALM_SITES } from '../../../../shared/fleet/focus/calm-rules'
import type { FocusMood } from '../../../../shared/fleet/focus/focus-session'
import { useMoodCalmSwitches } from './calm-store'
import { FocusCalmPanel } from './FocusCalmPanel'

export function FocusMoodCalmLine({ mood }: { mood: FocusMood }): React.JSX.Element {
  const t = useTranslate()
  const switches = useMoodCalmSwitches(mood)
  const [open, setOpen] = useState(false)
  const names = CALM_SITES.filter((site) => switches[site.id]).map((site) => site.name)
  if (open) {
    return (
      <div className="rounded-md border border-border p-2">
        <FocusCalmPanel mood={mood} onBack={() => setOpen(false)} />
      </div>
    )
  }
  const sites =
    names.length === 0
      ? t('fleet.focus.moodCalmsNone', 'Calms no sites')
      : names.length === CALM_SITES.length
        ? t('fleet.focus.moodCalmsAll', 'Calms all {{number}} sites', { number: names.length })
        : t('fleet.focus.moodCalms', 'Calms {{sites}}', { sites: names.join(', ') })
  return (
    <p className="text-[11px] leading-snug text-muted-foreground" data-forca-focus-mood-calm={mood}>
      {sites}
      {' · '}
      <button
        type="button"
        className="underline-offset-2 hover:text-foreground hover:underline"
        onClick={() => setOpen(true)}
        data-forca-focus-mood-calm-change=""
      >
        {t('fleet.focus.moodCalmChange', 'Change')}
      </button>
    </p>
  )
}
