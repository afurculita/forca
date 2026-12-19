// Forca fork: where the mini player goes (fleet/plans/media-player.md, step 4). The controls bar
// joins the video window flush, and a drop snaps the player to a screen corner or pins it to the
// bottom of Forca's left or right sidebar. Positions are Electron screen points.
import { MINI_BAR_HEIGHT, MINI_BAR_MIN_WIDTH, MINI_PILL_SIZE, type Box } from './mini-player'

export type Point = { x: number; y: number }
export type DockSide = 'left' | 'right'
export type Corner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
/** Where the user put the player last; the next mini player opens there too. */
export type MiniPlacement =
  | { kind: 'free'; at: Point | null }
  | { kind: 'corner'; corner: Corner }
  | { kind: 'sidebar'; side: DockSide }
/** Forca's sidebars on screen, or null when one is closed. */
export type Sidebars = { left: Box | null; right: Box | null }
/** Which side of the controls bar the video sits on. */
export type VideoSide = 'below' | 'above'

/** The sound pill can get this narrow in a sidebar. */
export const MINI_PILL_MIN_WIDTH = 260

const EDGE = 16
const SIDEBAR_INSET = 8
/** A drop this close to a corner's spot snaps to it. */
const SNAP_DISTANCE = 140
const CORNERS: readonly Corner[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right']

function contains(box: Box, point: Point): boolean {
  return (
    point.x >= box.x &&
    point.x < box.x + box.width &&
    point.y >= box.y &&
    point.y < box.y + box.height
  )
}

/** The controls bar joined to the video: flush on top, or flush under it when the top has no room. */
export function joinedBar(video: Box, workArea: Box): { bar: Box; videoSide: VideoSide } {
  const width = Math.max(MINI_BAR_MIN_WIDTH, Math.round(video.width))
  const x = video.x + Math.round((video.width - width) / 2)
  const above = video.y - MINI_BAR_HEIGHT
  if (above >= workArea.y) {
    return { bar: { x, y: above, width, height: MINI_BAR_HEIGHT }, videoSide: 'below' }
  }
  return {
    bar: { x, y: video.y + video.height, width, height: MINI_BAR_HEIGHT },
    videoSide: 'above'
  }
}

/** The bar on top and the video under it, filling `box`. */
export function splitPlayer(box: Box): { bar: Box; video: Box } {
  return {
    bar: { x: box.x, y: box.y, width: box.width, height: MINI_BAR_HEIGHT },
    video: {
      x: box.x,
      y: box.y + MINI_BAR_HEIGHT,
      width: box.width,
      height: Math.max(1, box.height - MINI_BAR_HEIGHT)
    }
  }
}

/** The player's height at a width: the bar plus the video at its own shape, or the pill. */
export function playerHeight(width: number, isVideo: boolean, video: Box | null): number {
  if (!isVideo) {
    return MINI_PILL_SIZE.height
  }
  const ratio = video && video.width > 0 ? video.height / video.width : 9 / 16
  return MINI_BAR_HEIGHT + Math.round(width * ratio)
}

export function centre(box: Box): Point {
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

export function sameBox(a: Box | null, b: Box | null): boolean {
  return (
    a !== null &&
    b !== null &&
    a.x === b.x &&
    a.y === b.y &&
    a.width === b.width &&
    a.height === b.height
  )
}

export function shiftBox(box: Box, dx: number, dy: number): Box {
  return { ...box, x: box.x + dx, y: box.y + dy }
}

export function union(a: Box, b: Box): Box {
  const x = Math.min(a.x, b.x)
  const y = Math.min(a.y, b.y)
  return {
    x,
    y,
    width: Math.max(a.x + a.width, b.x + b.width) - x,
    height: Math.max(a.y + a.height, b.y + b.height) - y
  }
}

export function cornerBox(workArea: Box, corner: Corner, width: number, height: number): Box {
  const left = corner.endsWith('left')
  const top = corner.startsWith('top')
  return {
    x: left ? workArea.x + EDGE : workArea.x + workArea.width - width - EDGE,
    y: top ? workArea.y + EDGE : workArea.y + workArea.height - height - EDGE,
    width,
    height
  }
}

/**
 * The player pinned to the bottom of a sidebar, as wide as the sidebar. A sidebar narrower than
 * the player's smallest width lets the player stick out toward the middle of the window.
 */
export function sidebarBox(
  sidebar: Box,
  side: DockSide,
  minWidth: number,
  heightFor: (width: number) => number
): Box {
  const width = Math.round(Math.max(minWidth, sidebar.width - 2 * SIDEBAR_INSET))
  const height = Math.round(heightFor(width))
  return {
    x:
      side === 'left'
        ? Math.round(sidebar.x + SIDEBAR_INSET)
        : Math.round(sidebar.x + sidebar.width - SIDEBAR_INSET - width),
    y: Math.round(sidebar.y + sidebar.height - SIDEBAR_INSET - height),
    width,
    height
  }
}

/** Keeps a box on the screen's work area. */
export function clampInto(box: Box, workArea: Box): Box {
  const x = Math.min(Math.max(box.x, workArea.x), workArea.x + workArea.width - box.width)
  const y = Math.min(Math.max(box.y, workArea.y), workArea.y + workArea.height - box.height)
  return { ...box, x: Math.max(workArea.x, x), y: Math.max(workArea.y, y) }
}

export type SnapInput = {
  /** The player where the drag left it. */
  player: Box
  /** Where the mouse let go. */
  pointer: Point
  workArea: Box
  sidebars: Sidebars
  minWidth: number
  heightFor: (width: number) => number
}

/** Where a dropped player goes: on a sidebar it pins there, near a corner it snaps, else it stays. */
export function snapPlayer(input: SnapInput): { placement: MiniPlacement; box: Box } {
  for (const side of ['left', 'right'] as const) {
    const sidebar = input.sidebars[side]
    if (sidebar && contains(sidebar, input.pointer)) {
      return {
        placement: { kind: 'sidebar', side },
        box: sidebarBox(sidebar, side, input.minWidth, input.heightFor)
      }
    }
  }
  const { width, height } = input.player
  let best: { corner: Corner; box: Box; distance: number } | null = null
  for (const corner of CORNERS) {
    const box = cornerBox(input.workArea, corner, width, height)
    const distance = Math.hypot(box.x - input.player.x, box.y - input.player.y)
    if (!best || distance < best.distance) {
      best = { corner, box, distance }
    }
  }
  if (best && best.distance <= SNAP_DISTANCE) {
    return { placement: { kind: 'corner', corner: best.corner }, box: best.box }
  }
  const box = clampInto(input.player, input.workArea)
  return { placement: { kind: 'free', at: { x: box.x, y: box.y } }, box }
}

/**
 * Where a placement puts a player of this size now, or null to leave it where it is (a free
 * player with no saved spot, or a pinned sidebar that is closed).
 */
export function placementBox(
  placement: MiniPlacement,
  player: Box,
  workArea: Box,
  sidebars: Sidebars,
  minWidth: number,
  heightFor: (width: number) => number
): Box | null {
  switch (placement.kind) {
    case 'free':
      return placement.at ? clampInto({ ...player, ...placement.at }, workArea) : null
    case 'corner':
      return cornerBox(workArea, placement.corner, player.width, player.height)
    case 'sidebar': {
      const sidebar = sidebars[placement.side]
      return sidebar ? sidebarBox(sidebar, placement.side, minWidth, heightFor) : null
    }
  }
}
