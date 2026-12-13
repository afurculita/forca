export const FORCA_ICON_MATERIALS = [
  { id: 'glass', label: 'Liquid Glass' },
  { id: 'clear', label: 'Clear Glass' },
  { id: 'flat', label: 'Flat' },
  { id: 'dark', label: 'Dark' },
  { id: 'clay', label: '3D' },
  { id: 'metal', label: 'Brushed metal' },
  { id: 'wood', label: 'Wood' },
  { id: 'paint', label: 'Painted' },
  { id: 'neon', label: 'Neon' },
  { id: 'paper', label: 'Paper cut' }
] as const

export type ForcaIconMaterial = (typeof FORCA_ICON_MATERIALS)[number]['id']

export const FORCA_ICON_MARKS = [
  { id: 'finOrb', label: 'Fin Orb' },
  { id: 'hookF', label: 'f' }
] as const

export type ForcaIconMark = (typeof FORCA_ICON_MARKS)[number]['id']

/** a→b is the tile gradient, fg the main shape, acc the second shape (orb or bar). */
export type ForcaIconColors = { a: string; b: string; fg: string; acc: string }

export const FORCA_ICON_PALETTES = [
  {
    id: 'sunset',
    label: 'Sunset',
    colors: { a: '#FF2E88', b: '#FFB23F', fg: '#FFFFFF', acc: '#FFE14D' }
  },
  {
    id: 'ocean',
    label: 'Ocean',
    colors: { a: '#0047FF', b: '#00D4FF', fg: '#FFFFFF', acc: '#7CFFEA' }
  },
  {
    id: 'grape',
    label: 'Grape',
    colors: { a: '#7B2CFF', b: '#FF4FD8', fg: '#FFFFFF', acc: '#FFD23F' }
  },
  {
    id: 'lime',
    label: 'Lime',
    colors: { a: '#B6F500', b: '#00C98D', fg: '#0B2A1D', acc: '#FFFFFF' }
  },
  {
    id: 'orca',
    label: 'Orca',
    colors: { a: '#16161D', b: '#3A3D52', fg: '#FFFFFF', acc: '#FF4F7B' }
  },
  {
    id: 'coral',
    label: 'Coral',
    colors: { a: '#FF5E62', b: '#FF9966', fg: '#FFFFFF', acc: '#2B1B6B' }
  },
  {
    id: 'mint',
    label: 'Mint',
    colors: { a: '#A8FFEB', b: '#4FD1C5', fg: '#073B3A', acc: '#FF5E9C' }
  },
  {
    id: 'lava',
    label: 'Lava',
    colors: { a: '#FF3D00', b: '#FFD000', fg: '#1A0A00', acc: '#FFFFFF' }
  },
  {
    id: 'arctic',
    label: 'Arctic',
    colors: { a: '#F4F8FF', b: '#D6E4FF', fg: '#0B0B14', acc: '#2B6BFF' }
  },
  {
    id: 'berry',
    label: 'Berry',
    colors: { a: '#E0007A', b: '#5B0FBF', fg: '#FFFFFF', acc: '#00E0FF' }
  }
] as const

export const FORCA_ICON_CUSTOM_PALETTE = 'custom'

export type ForcaIconDesign = {
  mark: ForcaIconMark
  material: ForcaIconMaterial
  /** A palette id, or `custom` once a color was edited by hand. */
  palette: string
  colors: ForcaIconColors
}

export const DEFAULT_FORCA_ICON_DESIGN: ForcaIconDesign = {
  mark: 'finOrb',
  material: 'glass',
  palette: 'sunset',
  colors: { ...FORCA_ICON_PALETTES[0].colors }
}

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/

function pickColor(value: unknown, fallback: string): string {
  return typeof value === 'string' && HEX_COLOR.test(value) ? value.toUpperCase() : fallback
}

function pickId<T extends string>(value: unknown, ids: readonly { id: T }[], fallback: T): T {
  return ids.find((option) => option.id === value)?.id ?? fallback
}

/** Settings files can be hand-edited or old, so anything unknown falls back to the default design. */
export function normalizeForcaIconDesign(value: unknown): ForcaIconDesign {
  const input =
    typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {}
  const colorsInput =
    typeof input.colors === 'object' && input.colors !== null
      ? (input.colors as Record<string, unknown>)
      : {}
  const fallback = DEFAULT_FORCA_ICON_DESIGN
  const palette =
    input.palette === FORCA_ICON_CUSTOM_PALETTE ||
    FORCA_ICON_PALETTES.some((option) => option.id === input.palette)
      ? (input.palette as string)
      : fallback.palette
  return {
    mark: pickId(input.mark, FORCA_ICON_MARKS, fallback.mark),
    material: pickId(input.material, FORCA_ICON_MATERIALS, fallback.material),
    palette,
    colors: {
      a: pickColor(colorsInput.a, fallback.colors.a),
      b: pickColor(colorsInput.b, fallback.colors.b),
      fg: pickColor(colorsInput.fg, fallback.colors.fg),
      acc: pickColor(colorsInput.acc, fallback.colors.acc)
    }
  }
}

export const FORCA_ICON_CHANNELS = {
  getDesign: 'fleet:icon:getDesign',
  apply: 'fleet:icon:apply'
} as const

export type ForcaIconApplyResult = { ok: true } | { ok: false; message: string }

export type ForcaIconApi = {
  getDesign: () => Promise<ForcaIconDesign>
  /** `png` is the rendered 1024px icon; main stores it as the custom app icon and applies it. */
  apply: (design: ForcaIconDesign, png: Uint8Array) => Promise<ForcaIconApplyResult>
}
