// Prints the default Forca icon as SVG: `bun fleet/brand/default-icon-svg.ts mac|full`.
import { DEFAULT_FORCA_ICON_DESIGN } from '../../src/shared/fleet/forca-icon'
import { buildForcaIconSvg } from '../../src/shared/fleet/forca-icon-svg'

const frame = process.argv[2] === 'full' ? 'full' : 'mac'
process.stdout.write(buildForcaIconSvg(DEFAULT_FORCA_ICON_DESIGN, frame, 'd'))
