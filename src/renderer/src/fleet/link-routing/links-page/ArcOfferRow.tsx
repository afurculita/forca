import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { useArcOffer } from '../arc-offer'

/**
 * Forca fork (fleet/plans/link-routing-next.md, step 7): Arc's routes, offered once under "Needs
 * you". Import opens the Arc import dialog; Not now hides the offer for good.
 */
export function ArcOfferRow({ onImport }: { onImport: () => void }): React.JSX.Element | null {
  const t = useTranslate()
  const status = useArcOffer((state) => state.status)
  const count = useArcOffer((state) => state.count)
  if (status !== 'offered') {
    return null
  }
  return (
    <div
      data-testid="fleet-arc-offer"
      className="flex flex-wrap items-center gap-3 rounded-md px-2 py-2 hover:bg-foreground/[0.04]"
    >
      <div className="min-w-0 flex-1">
        <p className="text-[13px] text-foreground">
          {t('fleet.linkRouting.arcOffer.title', 'Arc has {{count}} link routes Forca can use', {
            count,
            defaultValue_one: 'Arc has {{count}} link route Forca can use'
          })}
        </p>
        <p className="text-[12px] text-muted-foreground">
          {t(
            'fleet.linkRouting.arcOffer.why',
            'Arc stops working on 22 December. Bring its routes over before then.'
          )}
        </p>
      </div>
      <Button
        type="button"
        variant="ghost-muted"
        size="sm"
        onClick={() => useArcOffer.getState().finish()}
      >
        {t('fleet.linkRouting.arcOffer.notNow', 'Not now')}
      </Button>
      <Button type="button" variant="outline" size="sm" onClick={onImport}>
        {t('fleet.linkRouting.arcOffer.import', 'Import…')}
      </Button>
    </div>
  )
}
