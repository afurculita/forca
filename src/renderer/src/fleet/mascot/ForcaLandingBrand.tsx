import type React from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { OrcaMascot } from './OrcaMascot'

/** Forca fork: the start screen's brand, a waving orca over the Forca name, instead of Orca's logo tile. */
export function ForcaLandingBrand(): React.JSX.Element {
  const t = useTranslate()
  return (
    <>
      <OrcaMascot pose="hello" size={124} />
      <h1 className="text-4xl font-bold tracking-tight text-foreground">
        {t('fleet.landing.title', 'Forca')}
      </h1>
    </>
  )
}
