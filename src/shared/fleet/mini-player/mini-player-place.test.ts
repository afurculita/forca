import { describe, expect, it } from 'vitest'
import { MINI_BAR_HEIGHT } from './mini-player'
import {
  clampInto,
  joinedBar,
  placementBox,
  sidebarBox,
  snapPlayer,
  splitPlayer
} from './mini-player-place'

const area = { x: 0, y: 25, width: 1440, height: 875 }
const heightFor = (width: number): number => MINI_BAR_HEIGHT + Math.round((width * 9) / 16)
const sidebars = {
  left: { x: 60, y: 60, width: 320, height: 800 },
  right: { x: 1100, y: 60, width: 340, height: 800 }
}

describe('joinedBar', () => {
  it('sits flush on top of the video, as wide as it', () => {
    expect(joinedBar({ x: 900, y: 500, width: 480, height: 270 }, area)).toEqual({
      bar: { x: 900, y: 500 - MINI_BAR_HEIGHT, width: 480, height: MINI_BAR_HEIGHT },
      videoSide: 'below'
    })
  })

  it('goes flush under the video when the top has no room', () => {
    const { bar, videoSide } = joinedBar({ x: 900, y: 40, width: 480, height: 270 }, area)
    expect(bar.y).toBe(310)
    expect(videoSide).toBe('above')
  })

  it('keeps the least width, centred on a narrow video', () => {
    const { bar } = joinedBar({ x: 1000, y: 500, width: 200, height: 112 }, area)
    expect(bar.width).toBe(320)
    expect(bar.x).toBe(940)
  })
})

describe('splitPlayer', () => {
  it('puts the bar on top and the video under it', () => {
    expect(splitPlayer({ x: 10, y: 20, width: 400, height: MINI_BAR_HEIGHT + 225 })).toEqual({
      bar: { x: 10, y: 20, width: 400, height: MINI_BAR_HEIGHT },
      video: { x: 10, y: 20 + MINI_BAR_HEIGHT, width: 400, height: 225 }
    })
  })
})

describe('snapPlayer', () => {
  const player = { x: 700, y: 400, width: 400, height: 317 }

  it('pins to the bottom of the sidebar the mouse lets go over', () => {
    const left = snapPlayer({
      player,
      pointer: { x: 200, y: 500 },

      workArea: area,
      sidebars,
      minWidth: 320,
      heightFor
    })
    expect(left.placement).toEqual({ kind: 'sidebar', side: 'left' })
    expect(left.box).toEqual({ x: 68, y: 852 - heightFor(320), width: 320, height: heightFor(320) })
    const right = snapPlayer({
      player,
      pointer: { x: 1200, y: 500 },
      workArea: area,
      sidebars,
      minWidth: 320,
      heightFor
    })
    expect(right.placement).toEqual({ kind: 'sidebar', side: 'right' })
    expect(right.box.x + right.box.width).toBe(1432)
  })

  it('snaps to a near corner', () => {
    const near = { ...player, x: 1000, y: 520 }
    const result = snapPlayer({
      player: near,
      pointer: { x: 1050, y: 600 },
      workArea: area,
      sidebars: { left: null, right: null },
      minWidth: 320,
      heightFor
    })
    expect(result.placement).toEqual({ kind: 'corner', corner: 'bottom-right' })
    expect(result.box).toEqual({ x: 1024, y: 567, width: 400, height: 317 })
  })

  it('stays where it was dropped, kept on the screen, when nothing is near', () => {
    const result = snapPlayer({
      player,
      pointer: { x: 750, y: 450 },
      workArea: area,
      sidebars: { left: null, right: null },
      minWidth: 320,
      heightFor
    })
    expect(result).toEqual({ placement: { kind: 'free', at: { x: 700, y: 400 } }, box: player })
  })
})

describe('placementBox', () => {
  const player = { x: 0, y: 0, width: 400, height: 317 }

  it('puts the player back where it was pinned', () => {
    expect(
      placementBox({ kind: 'corner', corner: 'top-left' }, player, area, sidebars, 320, heightFor)
    ).toEqual({ x: 16, y: 41, width: 400, height: 317 })
    expect(
      placementBox({ kind: 'sidebar', side: 'right' }, player, area, sidebars, 320, heightFor)
    ).toEqual(sidebarBox(sidebars.right, 'right', 320, heightFor))
    expect(
      placementBox({ kind: 'free', at: { x: 2000, y: 50 } }, player, area, sidebars, 320, heightFor)
    ).toEqual({ x: 1040, y: 50, width: 400, height: 317 })
  })

  it('leaves the player alone with no saved spot or a closed sidebar', () => {
    const closed = { left: null, right: null }
    expect(
      placementBox({ kind: 'free', at: null }, player, area, closed, 320, heightFor)
    ).toBeNull()
    expect(
      placementBox({ kind: 'sidebar', side: 'left' }, player, area, closed, 320, heightFor)
    ).toBeNull()
  })
})

describe('clampInto', () => {
  it('keeps the box on the work area', () => {
    expect(clampInto({ x: -50, y: 2000, width: 100, height: 100 }, area)).toEqual({
      x: 0,
      y: 800,
      width: 100,
      height: 100
    })
  })
})
