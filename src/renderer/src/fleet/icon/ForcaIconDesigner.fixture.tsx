import { defineFixture } from '../../component-fixtures/component-fixture'
import {
  DEFAULT_FORCA_ICON_DESIGN,
  FORCA_ICON_PALETTES,
  type ForcaIconApi
} from '../../../../shared/fleet/forca-icon'
import { ForcaIconDesigner } from './ForcaIconDesigner'

const api = (design = DEFAULT_FORCA_ICON_DESIGN): ForcaIconApi => ({
  getDesign: async () => design,
  apply: async () => ({ ok: true })
})

export const defaultDesign = defineFixture({
  width: 620,
  render: () => <ForcaIconDesigner api={api()} isActive onApplied={() => {}} />
})

export const woodOcean = defineFixture({
  width: 620,
  render: () => (
    <ForcaIconDesigner
      api={api({
        mark: 'hookF',
        material: 'wood',
        palette: 'ocean',
        colors: { ...FORCA_ICON_PALETTES[1].colors }
      })}
      isActive={false}
      onApplied={() => {}}
    />
  )
})
