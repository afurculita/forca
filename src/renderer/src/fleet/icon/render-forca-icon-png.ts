import type { ForcaIconDesign } from '../../../../shared/fleet/forca-icon'
import { buildForcaIconSvg, type ForcaIconFrame } from '../../../../shared/fleet/forca-icon-svg'

const ICON_SIDE = 1024

export function forcaIconDataUrl(
  design: ForcaIconDesign,
  frame: ForcaIconFrame,
  idPrefix: string
): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(buildForcaIconSvg(design, frame, idPrefix))}`
}

/** macOS gets Apple's shaped tile; other platforms get the full-bleed tile they expect. */
function platformFrame(): ForcaIconFrame {
  return navigator.userAgent.includes('Macintosh') ? 'mac' : 'full'
}

export async function renderForcaIconPng(design: ForcaIconDesign): Promise<Uint8Array> {
  const image = new Image()
  image.src = forcaIconDataUrl(design, platformFrame(), 'png')
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = ICON_SIDE
  canvas.height = ICON_SIDE
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Canvas 2D is unavailable')
  }
  context.drawImage(image, 0, 0, ICON_SIDE, ICON_SIDE)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) {
    throw new Error('Could not encode the icon')
  }
  return new Uint8Array(await blob.arrayBuffer())
}
