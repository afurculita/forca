import type { ForcaIconColors, ForcaIconMark } from './forca-icon'

/** Shared pieces of the Forca icon art: the tile shape, the marks, colors and common SVG defs. */
export type Layer = { d: string; role: 'fg' | 'acc'; cx: number; cy: number }

// Apple's continuous corner: superellipse (exponent 2.4) over 216/824 of the side.
export const TILE_PATH = ((): string => {
  const n = 2.4
  const r = (216 / 824) * 200
  const corners: [number, number, number][] = [
    [200 - r, 200 - r, 0],
    [r, 200 - r, 90],
    [r, r, 180],
    [200 - r, r, 270]
  ]
  const points: string[] = []
  for (const [cx, cy, start] of corners) {
    for (let i = 0; i <= 24; i++) {
      const t = ((start + (i / 24) * 90) * Math.PI) / 180
      const c = Math.cos(t)
      const s = Math.sin(t)
      const x = cx + r * Math.sign(c) * Math.abs(c) ** (2 / n)
      const y = cy + r * Math.sign(s) * Math.abs(s) ** (2 / n)
      points.push(`${x.toFixed(2)} ${y.toFixed(2)}`)
    }
  }
  return `M${points.join('L')}Z`
})()

export const MARK_LAYERS: Record<ForcaIconMark, Layer[]> = {
  finOrb: [
    { d: 'M38 116A48 48 0 1 0 134 116A48 48 0 1 0 38 116Z', role: 'acc', cx: 86, cy: 116 },
    { d: 'M70 166C84 126 106 87 152 44C140 96 142 132 156 166Z', role: 'fg', cx: 124, cy: 124 }
  ],
  hookF: [
    {
      d: 'M78 168V78A50 50 0 0 1 136.68 28.76A14 14 0 0 1 131.82 56.33A22 22 0 0 0 106 78V168A14 14 0 0 1 78 168Z',
      role: 'fg',
      cx: 96,
      cy: 100
    },
    { d: 'M65 102H125A13 13 0 0 1 125 128H65A13 13 0 0 1 65 102Z', role: 'acc', cx: 95, cy: 115 }
  ]
}

function rgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function mix(from: string, to: string, t: number): string {
  const a = rgb(from)
  const b = rgb(to)
  return `#${a
    .map((v, i) =>
      Math.round(v + (b[i] - v) * t)
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`
}

export function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export type Ctx = { p: string; c: ForcaIconColors; layers: Layer[] }

export const colorOf = (ctx: Ctx, layer: Layer): string =>
  layer.role === 'acc' ? ctx.c.acc : ctx.c.fg
export const url = (ctx: Ctx, id: string): string => `url(#${ctx.p}${id})`
export const clipTile = (ctx: Ctx, inner: string): string =>
  `<g clip-path="${url(ctx, 't')}">${inner}</g>`
export const scaled = (layer: Layer, s: number): string =>
  `translate(${layer.cx} ${layer.cy}) scale(${s}) translate(${-layer.cx} ${-layer.cy})`

export function commonDefs(ctx: Ctx): string {
  const { p, c } = ctx
  const blur = (name: string, sd: number): string =>
    `<filter id="${p}${name}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${sd}"/></filter>`
  return `<clipPath id="${p}t"><path d="${TILE_PATH}"/></clipPath>
<linearGradient id="${p}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.a}"/><stop offset="1" stop-color="${c.b}"/></linearGradient>
<linearGradient id="${p}rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#fff" stop-opacity=".18"/><stop offset=".65" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity=".8"/></linearGradient>
${blur('b1', 1.2)}${blur('b3', 3)}${blur('b6', 6)}${blur('b10', 10)}${blur('b20', 20)}`
}

export function noiseFilter(
  id: string,
  frequency: string,
  octaves: number,
  seed: number,
  tail: string,
  type = 'fractalNoise'
): string {
  return `<filter id="${id}" filterUnits="userSpaceOnUse" x="0" y="0" width="200" height="200"><feTurbulence type="${type}" baseFrequency="${frequency}" numOctaves="${octaves}" seed="${seed}"/>${tail}</filter>`
}

export function glassLayer(
  ctx: Ctx,
  i: number,
  layer: Layer,
  top: [string, number],
  bottom: [string, number],
  shadow: [string, number]
): string {
  const id = `${ctx.p}l${i}`
  const { d } = layer
  return `<defs><clipPath id="${id}c"><path d="${d}"/></clipPath><linearGradient id="${id}b" gradientUnits="userSpaceOnUse" x1="0" y1="30" x2="0" y2="175"><stop offset="0" stop-color="${top[0]}" stop-opacity="${top[1]}"/><stop offset="1" stop-color="${bottom[0]}" stop-opacity="${bottom[1]}"/></linearGradient></defs>
<path d="${d}" fill="${shadow[0]}" opacity="${shadow[1]}" filter="${url(ctx, 'b6')}" transform="translate(0 7)"/>
<g clip-path="url(#${id}c)"><rect width="200" height="200" fill="url(#${id}b)"/>
<path d="${d}" fill="none" stroke="#fff" stroke-width="16" opacity=".55" filter="${url(ctx, 'b6')}" transform="translate(0 -6)"/>
<path d="${d}" fill="none" stroke="#fff" stroke-width="6" opacity=".95" filter="${url(ctx, 'b3')}" transform="translate(0 3)"/></g>
<path d="${d}" fill="none" stroke="${url(ctx, 'rim')}" stroke-width="1.6"/>`
}

export const glassTileShine = (ctx: Ctx): string =>
  `<path d="${TILE_PATH}" fill="none" stroke="#fff" stroke-width="10" opacity=".35" filter="${url(ctx, 'b6')}"/><ellipse cx="70" cy="14" rx="90" ry="26" fill="#fff" opacity=".25" filter="${url(ctx, 'b10')}"/>`

export const puffFilter = (
  id: string,
  blur: number,
  scale: number,
  exponent: number,
  k3: number
): string =>
  `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceAlpha" stdDeviation="${blur}" result="bl"/><feSpecularLighting in="bl" surfaceScale="${scale}" specularConstant=".85" specularExponent="${exponent}" lighting-color="#fff" result="sp"><feDistantLight azimuth="225" elevation="48"/></feSpecularLighting><feComposite in="sp" in2="SourceAlpha" operator="in" result="spc"/><feComposite in="SourceGraphic" in2="spc" operator="arithmetic" k1="0" k2="1" k3="${k3}" k4="0"/></filter>`
