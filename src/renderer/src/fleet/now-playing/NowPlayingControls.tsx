// Forca fork: the "now playing" card's middle row, shaped by what plays (fleet/plans/media-player.md,
// step 5). Video: back 10, play, forward 10, next when the site has one. Music: previous, play,
// next when the site has them (2A). Podcasts: back 15, play, forward 30 and a speed chip (2B).
import type React from 'react'
import { Pause, Play, RotateCcw, RotateCw, SkipBack, SkipForward } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import {
  nextPodcastRate,
  type NowPlayingCommand,
  type NowPlayingEntry,
  type NowPlayingShape
} from './now-playing-model'

const VIDEO_SKIP = 10
const PODCAST_BACK = 15
const PODCAST_FORWARD = 30

export function CardButton({
  label,
  onClick,
  children,
  big
}: {
  label: string
  onClick: () => void
  children: React.ReactNode
  big?: boolean
}): React.JSX.Element {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={
        big
          ? 'flex size-8 items-center justify-center rounded-full bg-foreground/10 text-foreground outline-none hover:bg-foreground/15 focus-visible:ring-2 focus-visible:ring-ring'
          : 'flex size-7 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-foreground/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring'
      }
    >
      {children}
    </button>
  )
}

type Send = (command: NowPlayingCommand) => void

function SkipButtons({
  back,
  forward,
  send,
  children
}: {
  back: number
  forward: number
  send: Send
  children: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <>
      <CardButton
        label={t('fleet.nowPlaying.back', 'Back {{seconds}} seconds', { seconds: back })}
        onClick={() => send({ type: 'seekBy', seconds: -back })}
      >
        <RotateCcw size={15} aria-hidden />
      </CardButton>
      {children}
      <CardButton
        label={t('fleet.nowPlaying.forward', 'Forward {{seconds}} seconds', { seconds: forward })}
        onClick={() => send({ type: 'seekBy', seconds: forward })}
      >
        <RotateCw size={15} aria-hidden />
      </CardButton>
    </>
  )
}

export function ShapeControls({
  entry,
  shape,
  send
}: {
  entry: NowPlayingEntry
  shape: NowPlayingShape
  send: Send
}): React.JSX.Element {
  const t = useTranslate()
  const hasNext = entry.actions.includes('nexttrack')
  const hasPrevious = entry.actions.includes('previoustrack')
  const play = (
    <CardButton
      big
      label={
        entry.paused ? t('fleet.nowPlaying.play', 'Play') : t('fleet.nowPlaying.pause', 'Pause')
      }
      onClick={() => send({ type: entry.paused ? 'play' : 'pause' })}
    >
      {entry.paused ? <Play size={15} aria-hidden /> : <Pause size={15} aria-hidden />}
    </CardButton>
  )
  const next = hasNext ? (
    <CardButton label={t('fleet.nowPlaying.next', 'Next')} onClick={() => send({ type: 'next' })}>
      <SkipForward size={15} aria-hidden />
    </CardButton>
  ) : null
  if (shape === 'podcast') {
    const rate = Math.round(entry.rate * 100) / 100
    return (
      <>
        <SkipButtons back={PODCAST_BACK} forward={PODCAST_FORWARD} send={send}>
          {play}
        </SkipButtons>
        <button
          type="button"
          data-now-playing-speed
          title={t('fleet.nowPlaying.speed', 'Speed')}
          onClick={() => send({ type: 'rate', rate: nextPodcastRate(entry.rate) })}
          className="h-6 rounded-full bg-foreground/10 px-2 text-[11px] text-foreground tabular-nums outline-none hover:bg-foreground/15 focus-visible:ring-2 focus-visible:ring-ring"
        >
          {rate}×
        </button>
      </>
    )
  }
  if (shape === 'music' && (hasNext || hasPrevious)) {
    return (
      <>
        {hasPrevious ? (
          <CardButton
            label={t('fleet.nowPlaying.previous', 'Previous')}
            onClick={() => send({ type: 'previous' })}
          >
            <SkipBack size={15} aria-hidden />
          </CardButton>
        ) : null}
        {play}
        {next}
      </>
    )
  }
  return (
    <>
      <SkipButtons back={VIDEO_SKIP} forward={VIDEO_SKIP} send={send}>
        {play}
      </SkipButtons>
      {next}
    </>
  )
}
