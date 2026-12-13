import type { ForcaIconDesign } from './forca-icon'
import {
  type Layer,
  TILE_PATH,
  MARK_LAYERS,
  mix,
  luminance,
  type Ctx,
  colorOf,
  url,
  clipTile,
  scaled,
  commonDefs,
  noiseFilter,
  glassLayer,
  glassTileShine,
  puffFilter
} from './forca-icon-svg-kit'

/**
 * Draws the Forca app icon as SVG. Art lives in a 200×200 tile; `frame` places it:
 * `tile` fills the view (previews), `mac` sits in Apple's 1024 grid (824 tile, 100 inset, shadow),
 * `full` fills 1024 for Windows and Linux.
 */
export type ForcaIconFrame = 'tile' | 'mac' | 'full'

function glass(ctx: Ctx): string {
  const { c } = ctx
  const tile = `<path d="${TILE_PATH}" fill="${url(ctx, 'g')}"/>${clipTile(
    ctx,
    `<circle cx="40" cy="30" r="70" fill="${mix(c.a, '#ffffff', 0.35)}" opacity=".5" filter="${url(ctx, 'b20')}"/><circle cx="170" cy="180" r="80" fill="${mix(c.b, '#000000', 0.15)}" opacity=".45" filter="${url(ctx, 'b20')}"/>${glassTileShine(ctx)}`
  )}<path d="${TILE_PATH}" fill="none" stroke="${url(ctx, 'rim')}" stroke-width="2.2"/>`
  const shadow: [string, number] = [mix(c.b, '#000000', 0.5), 0.35]
  return (
    tile +
    ctx.layers
      .map((l, i) =>
        l.role === 'acc'
          ? glassLayer(ctx, i, l, ['#ffffff', 0.92], [c.acc, 0.88], shadow)
          : glassLayer(
              ctx,
              i,
              l,
              ['#ffffff', 0.96],
              [luminance(c.fg) < 0.2 ? c.fg : '#ffffff', 0.62],
              shadow
            )
      )
      .join('')
  )
}

function clear(ctx: Ctx): string {
  const { c } = ctx
  const tile = `<path d="${TILE_PATH}" fill="#ffffff" fill-opacity=".18"/><path d="${TILE_PATH}" fill="${url(ctx, 'g')}" opacity=".14"/>${clipTile(
    ctx,
    glassTileShine(ctx)
  )}<path d="${TILE_PATH}" fill="none" stroke="${url(ctx, 'rim')}" stroke-width="2.4"/>`
  return (
    tile +
    ctx.layers
      .map((l, i) =>
        l.role === 'acc'
          ? glassLayer(ctx, i, l, [c.acc, 0.95], [c.acc, 0.82], ['#000000', 0.22])
          : glassLayer(ctx, i, l, [c.a, 0.92], [c.b, 0.8], ['#000000', 0.22])
      )
      .join('')
  )
}

function flat(ctx: Ctx): string {
  return `<path d="${TILE_PATH}" fill="${url(ctx, 'g')}"/>${ctx.layers
    .map((l) => `<path d="${l.d}" fill="${colorOf(ctx, l)}"/>`)
    .join('')}`
}

function dark(ctx: Ctx): string {
  return `<path d="${TILE_PATH}" fill="#15151C"/><path d="${TILE_PATH}" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="2"/>${ctx.layers
    .map((l) => `<path d="${l.d}" fill="${l.role === 'acc' ? ctx.c.acc : url(ctx, 'g')}"/>`)
    .join('')}`
}

function clay(ctx: Ctx): string {
  const { p } = ctx
  const defs = `<defs>${puffFilter(`${p}puff`, 3, 5, 18, 0.9)}${puffFilter(`${p}puffT`, 9, 4, 14, 0.55)}</defs>`
  const tile = `<path d="${TILE_PATH}" fill="${url(ctx, 'g')}" filter="${url(ctx, 'puffT')}"/>${clipTile(
    ctx,
    `<path d="${TILE_PATH}" fill="none" stroke="#fff" stroke-width="5" opacity=".45" filter="${url(ctx, 'b3')}" transform="translate(0 3)"/><path d="${TILE_PATH}" fill="none" stroke="#000" stroke-width="5" opacity=".22" filter="${url(ctx, 'b3')}" transform="translate(0 -3)"/>`
  )}`
  const glyph = ctx.layers
    .map((l) => {
      const col = colorOf(ctx, l)
      const side = mix(col, '#000000', 0.38)
      const depth = Array.from(
        { length: 9 },
        (_, k) =>
          `<path d="${l.d}" fill="${side}" transform="translate(${((9 - k) * 0.55).toFixed(2)} ${((9 - k) * 0.85).toFixed(2)})"/>`
      ).join('')
      return `<path d="${l.d}" fill="#000" opacity=".32" filter="${url(ctx, 'b6')}" transform="translate(5 12)"/>${depth}<path d="${l.d}" fill="${col}" filter="${url(ctx, 'puff')}"/>`
    })
    .join('')
  return defs + tile + glyph
}

function metal(ctx: Ctx): string {
  const { p, c } = ctx
  const steel = (base: string): string =>
    `<stop offset="0" stop-color="${mix(base, '#ffffff', 0.7)}"/><stop offset=".45" stop-color="${mix(base, '#9aa0aa', 0.45)}"/><stop offset=".52" stop-color="${mix(base, '#5f6570', 0.5)}"/><stop offset=".6" stop-color="${mix(base, '#c9cdd4', 0.4)}"/><stop offset="1" stop-color="${mix(base, '#ffffff', 0.55)}"/>`
  const defs = `<defs>
<linearGradient id="${p}mt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(c.a, '#ffffff', 0.45)}"/><stop offset=".25" stop-color="${mix(c.a, '#ffffff', 0.15)}"/><stop offset=".5" stop-color="${c.a}"/><stop offset=".53" stop-color="${mix(c.a, '#000000', 0.12)}"/><stop offset=".8" stop-color="${mix(c.b, '#ffffff', 0.12)}"/><stop offset="1" stop-color="${mix(c.b, '#000000', 0.22)}"/></linearGradient>
<linearGradient id="${p}fg" gradientUnits="userSpaceOnUse" x1="0" y1="30" x2="0" y2="175">${steel(c.fg)}</linearGradient>
<linearGradient id="${p}acc" gradientUnits="userSpaceOnUse" x1="0" y1="30" x2="0" y2="175"><stop offset="0" stop-color="${mix(c.acc, '#ffffff', 0.55)}"/><stop offset=".5" stop-color="${c.acc}"/><stop offset=".56" stop-color="${mix(c.acc, '#000000', 0.3)}"/><stop offset="1" stop-color="${mix(c.acc, '#ffffff', 0.25)}"/></linearGradient>
${noiseFilter(`${p}br`, '0.012 1.6', 2, 3, '<feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 1.2 0 0 0 -.5"/>')}
${noiseFilter(`${p}brd`, '0.01 1.9', 2, 9, '<feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.2 0 0 0 -.55"/>')}
${puffFilter(`${p}bev`, 1.2, 2.5, 30, 0.8)}</defs>`
  const tile = `<path d="${TILE_PATH}" fill="${url(ctx, 'mt')}"/>${clipTile(
    ctx,
    `<rect width="200" height="200" filter="${url(ctx, 'br')}" opacity=".5"/><rect width="200" height="200" filter="${url(ctx, 'brd')}" opacity=".3"/><ellipse cx="60" cy="40" rx="90" ry="40" fill="#fff" opacity=".2" filter="${url(ctx, 'b20')}"/>`
  )}<path d="${TILE_PATH}" fill="none" stroke="${url(ctx, 'rim')}" stroke-width="3"/>`
  const glyph = ctx.layers
    .map(
      (l, i) =>
        `<defs><clipPath id="${p}mc${i}"><path d="${l.d}"/></clipPath></defs><path d="${l.d}" fill="#000" opacity=".45" filter="${url(ctx, 'b1')}" transform="translate(0 2.5)"/><path d="${l.d}" fill="#fff" opacity=".55" transform="translate(0 -1)"/><path d="${l.d}" fill="${url(ctx, l.role)}" filter="${url(ctx, 'bev')}"/><g clip-path="url(#${p}mc${i})"><rect width="200" height="200" filter="${url(ctx, 'br')}" opacity=".35"/></g>`
    )
    .join('')
  return defs + tile + glyph
}

function wood(ctx: Ctx): string {
  const { p, c } = ctx
  const grain = (r: string, g: string, b: string): string =>
    `<feColorMatrix values="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 0 0 0 0 1"/><feComponentTransfer><feFuncR type="table" tableValues="${r}"/><feFuncG type="table" tableValues="${g}"/><feFuncB type="table" tableValues="${b}"/></feComponentTransfer>`
  const defs = `<defs>
${noiseFilter(`${p}wd`, '0.008 0.09', 4, 11, grain('0.42 0.72 0.5 0.8 0.46 0.74', '0.22 0.47 0.28 0.53 0.25 0.49', '0.1 0.26 0.14 0.3 0.12 0.27'))}
${noiseFilter(`${p}wl`, '0.006 0.12', 4, 5, grain('0.86 0.97 0.9 0.99', '0.72 0.88 0.76 0.9', '0.52 0.7 0.56 0.72'))}
<linearGradient id="${p}vn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`
  const tile = `${clipTile(
    ctx,
    `<rect width="200" height="200" filter="${url(ctx, 'wd')}"/><rect width="200" height="200" fill="${url(ctx, 'vn')}"/>`
  )}<path d="${TILE_PATH}" fill="none" stroke="#3b1d0a" stroke-opacity=".5" stroke-width="2"/>`
  const glyph = ctx.layers
    .map((l, i) => {
      const body =
        l.role === 'acc'
          ? `<rect width="200" height="200" fill="${c.acc}"/><ellipse cx="${l.cx - 14}" cy="${l.cy - 30}" rx="40" ry="16" fill="#fff" opacity=".4" filter="${url(ctx, 'b6')}"/>`
          : `<rect width="200" height="200" filter="${url(ctx, 'wl')}"/>`
      return `<defs><clipPath id="${p}wc${i}"><path d="${l.d}"/></clipPath></defs><g clip-path="url(#${p}wc${i})">${body}<path d="${l.d}" fill="none" stroke="#2a1406" stroke-width="5" opacity=".55" filter="${url(ctx, 'b1')}" transform="translate(1.2 1.8)"/></g><path d="${l.d}" fill="none" stroke="#2a1406" stroke-opacity=".6" stroke-width="1"/>`
    })
    .join('')
  return defs + tile + glyph
}

function paint(ctx: Ctx): string {
  const { p, c } = ctx
  const defs = `<defs>
<filter id="${p}rough" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="${p}roughL" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="3" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="22" xChannelSelector="R" yChannelSelector="G"/></filter>
${noiseFilter(`${p}grain`, '0.7', 2, 2, '<feColorMatrix values="0 0 0 0 .2 0 0 0 0 .12 0 0 0 0 .05 -.45 0 0 0 .28"/>')}
<filter id="${p}streak" filterUnits="userSpaceOnUse" x="-60" y="-60" width="320" height="320"><feTurbulence type="fractalNoise" baseFrequency="0.008 0.45" numOctaves="2" seed="12"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 1.1 0 0 0 -.45"/></filter>
${noiseFilter(`${p}blot`, '0.018', 2, 8, '<feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 .9 0 0 0 -.25"/>')}</defs>`
  const strokes: [string, string, number, number][] = [
    ['M-30 80C40 30 120 90 230 20', c.a, 84, 0.9],
    ['M-30 160C50 100 130 170 230 100', mix(c.a, c.b, 0.5), 78, 0.85],
    ['M-30 240C60 180 140 240 230 180', c.b, 92, 0.9]
  ]
  const tile = clipTile(
    ctx,
    `<rect width="200" height="200" fill="${mix(c.a, '#ffffff', 0.25)}"/>${strokes
      .map(
        ([d, col, w, o]) =>
          `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" opacity="${o}" filter="${url(ctx, 'roughL')}"/>`
      )
      .join(
        ''
      )}<rect x="-60" y="-60" width="320" height="320" filter="${url(ctx, 'streak')}" opacity=".4" transform="rotate(-24 100 100)"/><rect width="200" height="200" filter="${url(ctx, 'grain')}"/>`
  )
  const glyph = ctx.layers
    .map((l, i) => {
      const col = colorOf(ctx, l)
      return `<defs><clipPath id="${p}pc${i}"><path d="${l.d}"/></clipPath></defs><path d="${l.d}" fill="${col}" filter="${url(ctx, 'rough')}"/><g clip-path="url(#${p}pc${i})"><rect width="200" height="200" filter="${url(ctx, 'blot')}" opacity=".35"/></g><path d="${l.d}" fill="none" stroke="${mix(col, '#000000', 0.25)}" stroke-width="2.2" opacity=".5" filter="${url(ctx, 'rough')}"/>`
    })
    .join('')
  return defs + tile + glyph
}

function neon(ctx: Ctx): string {
  const { p, c } = ctx
  const tube = (l: Layer): string =>
    l.role === 'acc' ? c.acc : luminance(c.a) > 0.06 ? c.a : luminance(c.b) > 0.06 ? c.b : c.fg
  const defs = `<defs><linearGradient id="${p}nb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(c.a, '#000000', 0.82)}"/><stop offset="1" stop-color="#07050C"/></linearGradient>
<filter id="${p}glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`
  const tile = `<path d="${TILE_PATH}" fill="${url(ctx, 'nb')}"/>${clipTile(
    ctx,
    ctx.layers
      .map((l) => `<path d="${l.d}" fill="${tube(l)}" opacity=".35" filter="${url(ctx, 'b20')}"/>`)
      .join('')
  )}<path d="${TILE_PATH}" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="2"/>`
  const glyph = ctx.layers
    .map((l) => {
      const col = tube(l)
      return `<path d="${l.d}" fill="${col}" opacity=".12"/><path d="${l.d}" fill="none" stroke="${col}" stroke-width="6" stroke-linejoin="round" filter="${url(ctx, 'glow')}"/><path d="${l.d}" fill="none" stroke="${mix(col, '#ffffff', 0.7)}" stroke-width="1.8" stroke-linejoin="round"/>`
    })
    .join('')
  return defs + tile + glyph
}

function paper(ctx: Ctx): string {
  const { p, c } = ctx
  const defs = `<defs>${noiseFilter(`${p}pg`, '0.8', 2, 6, '<feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -.35 0 0 0 .2"/>')}</defs>`
  const tile = `<path d="${TILE_PATH}" fill="${url(ctx, 'g')}"/>`
  const glyph = ctx.layers
    .map((l) => {
      const col = colorOf(ctx, l)
      const toward = luminance(col) > 0.5 ? c.a : '#ffffff'
      return [1, 0.78, 0.56]
        .map(
          (s, k) =>
            `<g transform="${scaled(l, s)}"><path d="${l.d}" fill="#000" opacity=".3" filter="${url(ctx, 'b3')}" transform="translate(1.5 3.5)"/><path d="${l.d}" fill="${mix(col, toward, k * 0.2)}"/></g>`
        )
        .join('')
    })
    .join('')
  return (
    defs +
    tile +
    glyph +
    clipTile(ctx, `<rect width="200" height="200" filter="${url(ctx, 'pg')}"/>`)
  )
}

const MATERIAL_ART: Record<ForcaIconDesign['material'], (ctx: Ctx) => string> = {
  glass,
  clear,
  flat,
  dark,
  clay,
  metal,
  wood,
  paint,
  neon,
  paper
}

export function buildForcaIconSvg(
  design: ForcaIconDesign,
  frame: ForcaIconFrame,
  idPrefix = 'fi'
): string {
  const ctx: Ctx = { p: idPrefix, c: design.colors, layers: MARK_LAYERS[design.mark] }
  const art = MATERIAL_ART[design.material](ctx)
  const defs = `<defs>${commonDefs(ctx)}</defs>`
  if (frame === 'tile') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">${defs}${art}</svg>`
  }
  const [offset, scale] = frame === 'mac' ? [100, 824 / 200] : [0, 1024 / 200]
  // Apple's template shadow: 8px down, 16px blur, 25% black, expressed in tile units.
  const shadow =
    frame === 'mac'
      ? `<filter id="${idPrefix}sh" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${(16 / scale).toFixed(2)}"/></filter><path d="${TILE_PATH}" fill="#000" opacity="${design.material === 'clear' ? 0.12 : 0.25}" filter="url(#${idPrefix}sh)" transform="translate(0 ${(8 / scale).toFixed(2)})"/>`
      : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">${defs}<g transform="translate(${offset} ${offset}) scale(${scale})">${shadow}${art}</g></svg>`
}
