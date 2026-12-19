// Forca fork: puts the mini player where the user wants it (fleet/plans/media-player.md, FOR-466):
// the bar joined flush to the video, drags that move both, corner snaps, and pins to a sidebar.
import { screen, type BrowserWindow } from 'electron'
import { mainWindow } from '../../window/app-window-registry'
import { readSidebars } from './mini-player-sidebars'
import {
  MINI_BAR_MIN_WIDTH,
  MINI_PILL_SIZE,
  pickVideoWindow,
  type Box,
  type MiniPlayerDrag,
  type MiniPlayerMode
} from '../../../shared/fleet/mini-player/mini-player'
import {
  MINI_PILL_MIN_WIDTH,
  centre,
  joinedBar,
  placementBox,
  playerHeight,
  sameBox,
  shiftBox,
  snapPlayer,
  splitPlayer,
  union,
  type MiniPlacement,
  type Point,
  type Sidebars,
  type VideoSide
} from '../../../shared/fleet/mini-player/mini-player-place'
import {
  isMouseDown,
  joinFloatingWindows,
  setFloatingWindowFrame,
  unjoinFloatingWindow
} from './floating-window-native'
import { watchFloatingWindows, type ListedWindow } from './video-window-watch'

/** Where the user put the player last; kept while Forca runs. */
let placement: MiniPlacement = { kind: 'free', at: null }

/** A dragged video window counts as dropped once it has been still this long with the mouse up. */
const SETTLE_MS = 400
/** A sidebar may still be sliding when its new width is set; look once more after this. */
const SIDEBAR_SETTLE_MS = 300
function workAreaNear(point: Point): Box {
  return screen.getDisplayNearestPoint(point).workArea
}

export type MiniPlacer = {
  setMode: (mode: MiniPlayerMode) => void
  drag: (drag: MiniPlayerDrag) => void
  /** The main window says a sidebar opened, closed or changed width. */
  layoutChanged: () => void
  stop: () => void
}

/**
 * Places one mini window. `ownId` is its Mac window number; `onVideoSide` hears where the video
 * sits next to the bar (null for the sound pill) so the joined corners can go square.
 */
export function createMiniPlacer(
  win: BrowserWindow,
  ownId: number | null,
  onVideoSide: (side: VideoSide | null) => void
): MiniPlacer {
  let mode: MiniPlayerMode | null = null
  let video: ListedWindow | null = null
  /** The video window already widened once so the bar fits flush. */
  let widened: number | null = null
  /** Where Forca last put the video window; anything else was the user. */
  let setByUs: Box | null = null
  let videoSide: VideoSide | null = null
  let dragging: { pointer: Point; bar: Box; video: Box | null } | null = null
  let stopWatch: (() => void) | null = null
  let settleTimer: ReturnType<typeof setTimeout> | null = null
  let reading = false
  let readAgain = false
  const main = mainWindow()

  const live = (): boolean => !win.isDestroyed()

  const setSide = (side: VideoSide | null): void => {
    if (side !== videoSide) {
      videoSide = side
      onVideoSide(side)
    }
  }

  const setBar = (box: Box): void => {
    if (live() && !sameBox(win.getBounds(), box)) {
      win.setBounds(box)
    }
  }

  // Why the video first: the bar is its child window, so moving the video moves the bar too;
  // setting the bar after puts it exactly in place.
  const setVideo = (box: Box): void => {
    if (video && setFloatingWindowFrame(video.id, box)) {
      video = { ...video, bounds: box }
      setByUs = box
    }
  }

  const minWidth = (): number => (mode === 'video' ? MINI_BAR_MIN_WIDTH : MINI_PILL_MIN_WIDTH)

  const heightFor = (width: number): number =>
    playerHeight(width, mode === 'video', video?.bounds ?? null)

  /** The whole player: bar and video together, or the pill at its usual width. */
  const player = (): Box => {
    const bar = win.getBounds()
    if (mode === 'video' && video) {
      return union(bar, video.bounds)
    }
    return mode === 'audio' ? { ...bar, ...MINI_PILL_SIZE } : bar
  }

  const put = (box: Box): void => {
    if (mode === 'video' && video) {
      const parts = splitPlayer(box)
      setVideo(parts.video)
      setBar(parts.bar)
      setSide('below')
    } else if (mode === 'audio') {
      setBar({ ...box, height: MINI_PILL_SIZE.height })
    }
  }

  /** The bar follows the video: flush on top (or under it at the top of the screen). */
  const fitBar = (): void => {
    if (!video) {
      return
    }
    let box = video.bounds
    if (box.width < MINI_BAR_MIN_WIDTH && widened !== video.id) {
      widened = video.id
      const height = Math.round((box.height * MINI_BAR_MIN_WIDTH) / box.width)
      const x = box.x - Math.round((MINI_BAR_MIN_WIDTH - box.width) / 2)
      setVideo({ x, y: box.y, width: MINI_BAR_MIN_WIDTH, height })
      box = video.bounds
    }
    const joined = joinedBar(box, workAreaNear(centre(box)))
    setBar(joined.bar)
    setSide(joined.videoSide)
  }

  /** Puts the player in its saved place, if it has one. */
  const apply = (sidebars: Sidebars): void => {
    if (!live() || mode === null || dragging || (mode === 'video' && !video)) {
      return
    }
    const current = player()
    const box = placementBox(
      placement,
      current,
      workAreaNear(centre(current)),
      sidebars,
      minWidth(),
      heightFor
    )
    if (box) {
      put(box)
    } else if (mode === 'video') {
      fitBar()
    }
  }

  const refreshThenApply = (): void => {
    if (reading) {
      readAgain = true
      return
    }
    reading = true
    void readSidebars().then((sidebars) => {
      reading = false
      apply(sidebars)
      if (readAgain) {
        readAgain = false
        refreshThenApply()
      }
    })
  }

  /** Pinned to a sidebar: keep up with the Forca window and the sidebar's size. */
  const follow = (): void => {
    if (placement.kind === 'sidebar') {
      refreshThenApply()
    }
  }
  let layoutTimer: ReturnType<typeof setTimeout> | null = null
  main?.on('move', follow)
  main?.on('resize', follow)

  const drop = (pointer: Point, sidebars: Sidebars): void => {
    if (!live() || mode === null) {
      return
    }
    const result = snapPlayer({
      player: player(),
      pointer,
      workArea: workAreaNear(pointer),
      sidebars,
      minWidth: minWidth(),
      heightFor
    })
    placement = result.placement
    put(result.box)
  }

  // The user dragged the video window itself; once it is let go, snap it like a dragged bar.
  const settle = (): void => {
    if (settleTimer) {
      clearTimeout(settleTimer)
    }
    settleTimer = setTimeout(() => {
      settleTimer = null
      if (!live() || dragging) {
        return
      }
      if (isMouseDown()) {
        settle()
        return
      }
      const pointer = screen.getCursorScreenPoint()
      void readSidebars().then((sidebars) => drop(pointer, sidebars))
    }, SETTLE_MS)
  }

  const onWindows = (windows: ListedWindow[]): void => {
    if (!live() || mode !== 'video') {
      return
    }
    const found = pickVideoWindow(windows, ownId === null ? [] : [ownId])
    if (!found) {
      return
    }
    const previous = video
    video = found
    if (previous?.id !== found.id) {
      setByUs = null
      if (ownId !== null) {
        joinFloatingWindows(found.id, ownId)
      }
      fitBar()
      refreshThenApply()
      return
    }
    if (dragging || sameBox(found.bounds, previous.bounds) || sameBox(found.bounds, setByUs)) {
      return
    }
    // Moved or resized by the user (or by Chromium for a new video size).
    setByUs = null
    const resized =
      found.bounds.width !== previous.bounds.width || found.bounds.height !== previous.bounds.height
    placement = { kind: 'free', at: null }
    fitBar()
    if (!resized) {
      settle()
    }
  }

  const stopVideo = (): void => {
    stopWatch?.()
    stopWatch = null
    if (ownId !== null) {
      unjoinFloatingWindow(ownId)
    }
    video = null
    setByUs = null
  }

  return {
    setMode(next) {
      if (next === mode) {
        return
      }
      mode = next
      if (next === 'video') {
        stopWatch = watchFloatingWindows(onWindows)
        return
      }
      stopVideo()
      setSide(null)
      refreshThenApply()
    },
    drag(step) {
      if (!live() || mode === null) {
        return
      }
      const pointer = { x: Math.round(step.x), y: Math.round(step.y) }
      if (step.phase === 'start') {
        if (settleTimer) {
          clearTimeout(settleTimer)
          settleTimer = null
        }
        dragging = {
          pointer,
          bar: win.getBounds(),
          video: mode === 'video' && video ? video.bounds : null
        }
        return
      }
      if (!dragging) {
        return
      }
      const dx = pointer.x - dragging.pointer.x
      const dy = pointer.y - dragging.pointer.y
      if (dragging.video) {
        setVideo(shiftBox(dragging.video, dx, dy))
      }
      setBar(shiftBox(dragging.bar, dx, dy))
      if (step.phase === 'end') {
        dragging = null
        void readSidebars().then((sidebars) => drop(pointer, sidebars))
      }
    },
    layoutChanged() {
      follow()
      if (layoutTimer) {
        clearTimeout(layoutTimer)
      }
      layoutTimer = setTimeout(() => {
        layoutTimer = null
        follow()
      }, SIDEBAR_SETTLE_MS)
    },
    stop() {
      stopVideo()
      if (layoutTimer) {
        clearTimeout(layoutTimer)
      }
      if (settleTimer) {
        clearTimeout(settleTimer)
      }
      main?.removeListener('move', follow)
      main?.removeListener('resize', follow)
    }
  }
}
