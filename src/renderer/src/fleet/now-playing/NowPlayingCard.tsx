// Forca fork: the card that opens from the rail's "now playing" picture (fleet/plans/media-player.md,
// step 2, decided 1b B+A). Controls work in place; the title row takes you to the page. Music,
// podcasts and video each get their own controls (step 5, 2A and 2B).
import React from 'react'
import { PictureInPicture2, Volume2, VolumeX } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { formatVideoTime } from '../../../../shared/fleet/video/video-time'
import { useSpaceCatalog, useSpaceList } from '../spaces/space-data'
import {
  minutesLeft,
  nowPlayingShape,
  playedFraction,
  type NowPlayingCommand,
  type NowPlayingEntry
} from './now-playing-model'
import { CardButton, ShapeControls } from './NowPlayingControls'
import { openNowPlaying } from './now-playing-open'
import { openMiniPlayer } from './mini-player-actions'
import { controlNowPlaying } from './now-playing-watch'
import { NowPlayingPicture } from './NowPlayingPicture'

function siteName(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

export function NowPlayingCard({
  entry,
  onOpened
}: {
  entry: NowPlayingEntry
  onOpened: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const catalog = useSpaceCatalog()
  const spaces = useSpaceList()
  const space = spaces.find((item) => item.id === catalog.spaceOf.get(entry.worktreeId))
  const send = (command: NowPlayingCommand): void => {
    void controlNowPlaying(entry.pageId, command)
  }
  const open = (): void => {
    if (openNowPlaying(entry)) {
      onOpened()
    }
  }
  const seekAt = (event: React.MouseEvent<HTMLDivElement>): void => {
    if (entry.duration === null) {
      return
    }
    const box = event.currentTarget.getBoundingClientRect()
    const fraction = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width))
    send({ type: 'seekTo', time: fraction * entry.duration })
  }
  const shape = nowPlayingShape(entry)
  const left = shape === 'podcast' ? minutesLeft(entry) : null
  const where = [space?.name, siteName(entry.url)].filter(Boolean).join(' · ')
  const byline = [
    entry.artist,
    left === null
      ? ''
      : t('fleet.nowPlaying.minutesLeft', '{{minutes}} min left', { minutes: left })
  ]
    .filter(Boolean)
    .join(' · ')
  const picture = entry.artwork ?? entry.faviconUrl
  return (
    <div
      data-forca-now-playing
      className="flex flex-col gap-2"
      data-now-playing-card
      data-now-playing-shape={shape}
    >
      <button
        type="button"
        onClick={open}
        title={t('fleet.nowPlaying.open', 'Open the page')}
        className="flex items-center gap-2.5 rounded-md p-0.5 text-left outline-none hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <NowPlayingPicture
          src={picture}
          iconSize={18}
          className={
            shape === 'video'
              ? entry.artwork
                ? 'h-9 w-16 shrink-0 rounded-md object-cover'
                : 'size-9 shrink-0 rounded-md object-cover'
              : // Sound gets a square cover, bigger (2A, 2B).
                'size-11 shrink-0 rounded-md object-cover'
          }
        />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-[13px] leading-tight font-medium text-foreground">
            {entry.title || siteName(entry.url)}
          </span>
          {byline ? (
            <span className="block truncate text-xs text-muted-foreground">{byline}</span>
          ) : null}
          {where ? (
            <span className="block truncate text-[11px] text-muted-foreground">{where}</span>
          ) : null}
        </span>
      </button>
      <div className="flex flex-col gap-1">
        <div
          data-forca-now-playing-bar
          role="slider"
          tabIndex={-1}
          aria-label={t('fleet.nowPlaying.seek', 'Position')}
          aria-valuemin={0}
          aria-valuemax={Math.round(entry.duration ?? 0)}
          aria-valuenow={Math.round(entry.time)}
          onClick={seekAt}
        >
          <span style={{ width: `${playedFraction(entry) * 100}%` }} />
        </div>
        <div className="flex justify-between text-[11px] text-muted-foreground tabular-nums">
          <span>{formatVideoTime(entry.time)}</span>
          <span>
            {entry.duration === null
              ? t('fleet.nowPlaying.live', 'Live')
              : formatVideoTime(entry.duration)}
          </span>
        </div>
      </div>
      <div className="flex items-center justify-between">
        <ShapeControls entry={entry} shape={shape} send={send} />
        <CardButton
          label={
            entry.muted
              ? t('fleet.nowPlaying.unmute', 'Unmute')
              : t('fleet.nowPlaying.mute', 'Mute')
          }
          onClick={() => send({ type: 'mute', muted: !entry.muted })}
        >
          {entry.muted ? <VolumeX size={15} aria-hidden /> : <Volume2 size={15} aria-hidden />}
        </CardButton>
        {/* The mini player over all apps: video window and controls, or the sound pill (step 4). */}
        <CardButton
          label={t('fleet.nowPlaying.popOut', 'Pop out over all apps')}
          onClick={() => openMiniPlayer(entry.pageId)}
        >
          <PictureInPicture2 size={15} aria-hidden />
        </CardButton>
      </div>
    </div>
  )
}
