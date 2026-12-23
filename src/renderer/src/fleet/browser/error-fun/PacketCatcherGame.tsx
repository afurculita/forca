import { useEffect, useRef } from 'react'

const WIDTH = 480
const HEIGHT = 240
const PLAYER_W = 56
const PLAYER_H = 14
const ITEM = 16
const BEST_KEY = 'forca.errorGame.packetCatcher.best'
const ERROR_LABELS = ['404', '500', '503', 'ERR', 'NXD', 'RST']

type ItemKind = 'packet' | 'error' | 'bonus'
type Item = { x: number; y: number; vy: number; kind: ItemKind; label: string }
type Phase = 'ready' | 'playing' | 'paused' | 'over'
type Colors = {
  fg: string
  bg: string
  muted: string
  ok: string
  bad: string
  gold: string
  border: string
}

type State = {
  phase: Phase
  playerX: number
  items: Item[]
  score: number
  lives: number
  best: number
  spawnIn: number
  slowFor: number
  elapsed: number
  keys: { left: boolean; right: boolean }
  flash: number
}

function readBest(): number {
  const raw = Number(localStorage.getItem(BEST_KEY))
  return Number.isFinite(raw) ? raw : 0
}

function freshState(best: number): State {
  return {
    phase: 'ready',
    playerX: WIDTH / 2,
    items: [],
    score: 0,
    lives: 3,
    best,
    spawnIn: 0.4,
    slowFor: 0,
    elapsed: 0,
    keys: { left: false, right: false },
    flash: 0
  }
}

function readColors(el: HTMLElement): Colors {
  const style = getComputedStyle(el)
  const v = (name: string, fallback: string): string =>
    style.getPropertyValue(name).trim() || fallback
  return {
    fg: v('--foreground', '#f0f0f0'),
    bg: v('--background', '#0a0a0a'),
    muted: v('--muted-foreground', '#acacac'),
    ok: v('--status-success', '#86efac'),
    bad: v('--destructive', '#ff6568'),
    gold: v('--status-warning', '#eab308'),
    border: v('--border', 'rgba(255,255,255,0.1)')
  }
}

function spawn(state: State): Item {
  const roll = Math.random()
  const errorChance = Math.min(0.45, 0.22 + state.score / 400)
  const kind: ItemKind = roll < 0.04 ? 'bonus' : roll < 0.04 + errorChance ? 'error' : 'packet'
  const speed = 70 + Math.min(state.elapsed * 4, 170) + Math.random() * 40
  return {
    x: ITEM + Math.random() * (WIDTH - ITEM * 2),
    y: -ITEM,
    vy: speed,
    kind,
    label:
      kind === 'error'
        ? ERROR_LABELS[Math.floor(Math.random() * ERROR_LABELS.length)]
        : kind === 'bonus'
          ? 'DNS'
          : ''
  }
}

function step(state: State, dt: number): void {
  if (state.phase !== 'playing') {
    return
  }
  state.elapsed += dt
  state.flash = Math.max(0, state.flash - dt)
  state.slowFor = Math.max(0, state.slowFor - dt)
  const move = (state.keys.right ? 1 : 0) - (state.keys.left ? 1 : 0)
  state.playerX = Math.min(
    WIDTH - PLAYER_W / 2,
    Math.max(PLAYER_W / 2, state.playerX + move * 340 * dt)
  )
  state.spawnIn -= dt
  if (state.spawnIn <= 0) {
    state.items.push(spawn(state))
    state.spawnIn = Math.max(0.28, 0.85 - state.elapsed / 90)
  }
  const fall = state.slowFor > 0 ? 0.45 : 1
  const top = HEIGHT - 26
  const kept: Item[] = []
  for (const item of state.items) {
    item.y += item.vy * fall * dt
    const caught =
      item.y + ITEM / 2 >= top &&
      item.y - ITEM / 2 <= top + PLAYER_H &&
      Math.abs(item.x - state.playerX) <= PLAYER_W / 2 + ITEM / 2
    if (caught) {
      if (item.kind === 'packet') {
        state.score += 1
      } else if (item.kind === 'bonus') {
        state.score += 5
        state.slowFor = 3
      } else {
        state.lives -= 1
        state.flash = 0.3
      }
      continue
    }
    if (item.y - ITEM > HEIGHT) {
      continue
    }
    kept.push(item)
  }
  state.items = kept
  if (state.lives <= 0) {
    state.phase = 'over'
    if (state.score > state.best) {
      state.best = state.score
      localStorage.setItem(BEST_KEY, String(state.score))
    }
  }
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.fill()
}

function draw(ctx: CanvasRenderingContext2D, state: State, colors: Colors): void {
  ctx.clearRect(0, 0, WIDTH, HEIGHT)
  if (state.flash > 0) {
    ctx.fillStyle = colors.bad
    ctx.globalAlpha = state.flash
    ctx.fillRect(0, 0, WIDTH, HEIGHT)
    ctx.globalAlpha = 1
  }
  ctx.font = '600 9px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const item of state.items) {
    const color =
      item.kind === 'packet' ? colors.ok : item.kind === 'bonus' ? colors.gold : colors.bad
    ctx.fillStyle = color
    if (item.kind === 'bonus') {
      ctx.beginPath()
      ctx.arc(item.x, item.y, ITEM / 2 + 2, 0, Math.PI * 2)
      ctx.fill()
    } else {
      roundRect(ctx, item.x - ITEM / 2, item.y - ITEM / 2, ITEM, ITEM, 3)
    }
    if (item.label) {
      ctx.fillStyle = colors.bg
      ctx.fillText(item.label, item.x, item.y + 0.5)
    }
  }
  const top = HEIGHT - 26
  ctx.fillStyle = colors.fg
  roundRect(ctx, state.playerX - PLAYER_W / 2, top, PLAYER_W, PLAYER_H, 4)
  ctx.fillRect(state.playerX - PLAYER_W / 2 + 8, top - 8, 2, 8)
  ctx.fillRect(state.playerX + PLAYER_W / 2 - 10, top - 8, 2, 8)
  ctx.fillStyle = state.slowFor > 0 ? colors.gold : colors.ok
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(state.playerX - 14 + i * 8, top + 5, 4, 4)
  }
  ctx.fillStyle = colors.border
  ctx.fillRect(0, HEIGHT - 8, WIDTH, 1)

  ctx.textAlign = 'left'
  ctx.font = '500 12px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillStyle = colors.muted
  ctx.fillText(`packets ${state.score}   best ${state.best}`, 10, 14)
  ctx.textAlign = 'right'
  ctx.fillStyle = colors.bad
  ctx.fillText('♥'.repeat(Math.max(0, state.lives)), WIDTH - 10, 14)

  if (state.phase !== 'playing') {
    const lines =
      state.phase === 'ready'
        ? [
            'PACKET CATCHER',
            'Catch green packets. Dodge red errors. Gold DNS = slow-mo.',
            'Click or press Space to start · ← → or mouse to move'
          ]
        : state.phase === 'paused'
          ? ['PAUSED', 'Click or press Space to go on']
          : [
              state.score >= state.best && state.score > 0 ? 'NEW BEST!' : 'CONNECTION LOST',
              `You caught ${state.score} packets.`,
              'Click or press Space to play again'
            ]
    ctx.textAlign = 'center'
    ctx.fillStyle = colors.fg
    ctx.font = '700 16px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.fillText(lines[0], WIDTH / 2, HEIGHT / 2 - 22)
    ctx.font = '400 11px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.fillStyle = colors.muted
    lines.slice(1).forEach((line, i) => ctx.fillText(line, WIDTH / 2, HEIGHT / 2 + 2 + i * 18))
  }
}

/** Forca fork: a tiny original game for the browser error page. */
export function PacketCatcherGame(): React.JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) {
      return
    }
    const scale = window.devicePixelRatio || 1
    canvas.width = WIDTH * scale
    canvas.height = HEIGHT * scale
    ctx.scale(scale, scale)
    const colors = readColors(canvas)
    let state = freshState(readBest())
    let last = performance.now()
    let frame = 0

    const toggle = (): void => {
      if (state.phase === 'over') {
        state = { ...freshState(state.best), phase: 'playing' }
      } else {
        state.phase = state.phase === 'playing' ? 'paused' : 'playing'
      }
    }
    const loop = (now: number): void => {
      step(state, Math.min(0.05, (now - last) / 1000))
      last = now
      draw(ctx, state, colors)
      frame = requestAnimationFrame(loop)
    }
    const setKey = (event: KeyboardEvent, down: boolean): void => {
      if (event.key === 'ArrowLeft' || event.key === 'a') {
        state.keys.left = down
      } else if (event.key === 'ArrowRight' || event.key === 'd') {
        state.keys.right = down
      } else if (event.key === ' ' && down) {
        toggle()
      } else {
        return
      }
      event.preventDefault()
      event.stopPropagation()
    }
    const onKeyDown = (event: KeyboardEvent): void => setKey(event, true)
    const onKeyUp = (event: KeyboardEvent): void => setKey(event, false)
    const onPointerMove = (event: PointerEvent): void => {
      const rect = canvas.getBoundingClientRect()
      state.playerX = Math.min(
        WIDTH - PLAYER_W / 2,
        Math.max(PLAYER_W / 2, ((event.clientX - rect.left) / rect.width) * WIDTH)
      )
    }
    const pause = (): void => {
      if (state.phase === 'playing') {
        state.phase = 'paused'
      }
      state.keys = { left: false, right: false }
    }
    canvas.addEventListener('keydown', onKeyDown)
    canvas.addEventListener('keyup', onKeyUp)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerdown', toggle)
    canvas.addEventListener('blur', pause)
    document.addEventListener('visibilitychange', pause)
    canvas.focus({ preventScroll: true })
    frame = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(frame)
      canvas.removeEventListener('keydown', onKeyDown)
      canvas.removeEventListener('keyup', onKeyUp)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerdown', toggle)
      canvas.removeEventListener('blur', pause)
      document.removeEventListener('visibilitychange', pause)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      tabIndex={0}
      aria-label="Packet Catcher game. Space to start, arrow keys to move."
      data-forca-error-game=""
      className="mt-3 aspect-[2/1] w-full cursor-none rounded-md border border-border/70 bg-card outline-none focus-visible:ring-1 focus-visible:ring-ring"
    />
  )
}
