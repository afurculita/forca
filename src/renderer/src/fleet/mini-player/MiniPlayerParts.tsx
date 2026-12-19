// Forca fork: the mini player's two faces (fleet/plans/media-player.md, step 4): the video
// controls bar with its ⋯ menu, and the sound pill. Colours live in mini-player.css.
import type React from 'react'
import { useState } from 'react'
import {
  Captions,
  Ellipsis,
  Music,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X
} from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type {
  MiniPlayerCommand,
  MiniPlayerState
} from '../../../../shared/fleet/mini-player/mini-player'
import { chapterAt, formatVideoTime } from '../../../../shared/fleet/video/video-time'
import { MiniMenu } from './MiniPlayerMenu'

export type Send = (command: MiniPlayerCommand) => void

export function MiniButton({
  label,
  onClick,
  on,
  big,
  skip,
  children
}: {
  label: string
  onClick: () => void
  on?: boolean
  big?: boolean
  /** A ±10 s button; these hide when the player is narrow. */
  skip?: boolean
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={on}
      onClick={onClick}
      data-mini-button
      data-mini-skip={skip ? '' : undefined}
      className={cn('grid shrink-0 place-items-center rounded-full', big ? 'size-8' : 'size-7')}
    >
      {children}
    </button>
  )
}

function Picture({ state, size }: { state: MiniPlayerState; size: number }): React.JSX.Element {
  const [broken, setBroken] = useState(false)
  const src = state.artwork ?? state.faviconUrl
  return src && !broken ? (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      onError={() => setBroken(true)}
      data-mini-picture
      className="shrink-0 rounded object-cover"
      style={{ width: size, height: size }}
    />
  ) : (
    <span
      data-mini-picture
      className="grid shrink-0 place-items-center rounded"
      style={{ width: size, height: size }}
    >
      <Music size={Math.round(size / 2)} aria-hidden />
    </span>
  )
}

/** The title: a click opens the space and page and closes the mini player. */
function Title({ state, send }: { state: MiniPlayerState; send: Send }): React.JSX.Element {
  const t = useTranslate()
  const where = [state.artist, state.space, state.site].filter(Boolean).join(' · ')
  return (
    <button
      type="button"
      data-mini-player-title
      title={t('fleet.miniPlayer.goToPage', 'Go to the page')}
      onClick={() => send({ type: 'goToPage' })}
      data-mini-title
      className="min-w-0 flex-1 text-left"
    >
      <span className="block truncate text-[12.5px] leading-4 font-medium">{state.title}</span>
      {where ? (
        <span data-mini-muted className="block truncate text-[11px] leading-4">
          {where}
        </span>
      ) : null}
    </button>
  )
}

function Timeline({
  state,
  time,
  send
}: {
  state: MiniPlayerState
  time: number
  send: Send
}): React.JSX.Element {
  const t = useTranslate()
  const duration = state.duration
  const played = duration ? Math.min(1, time / duration) : 0
  const chapter = state.chapters.length > 0 ? state.chapters[chapterAt(state.chapters, time)] : null
  const seek = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (!duration) {
      return
    }
    const box = event.currentTarget.getBoundingClientRect()
    const fraction = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width))
    send({ type: 'seekTo', time: fraction * duration })
  }
  return (
    <div className="flex items-center gap-2 text-[10.5px] tabular-nums">
      <span data-mini-muted className="w-9 text-right">
        {formatVideoTime(time)}
      </span>
      <div
        role="slider"
        aria-label={t('fleet.nowPlaying.seek', 'Position')}
        aria-valuemin={0}
        aria-valuemax={duration ?? 0}
        aria-valuenow={Math.round(time)}
        aria-valuetext={chapter ? `${formatVideoTime(time)} · ${chapter.title}` : undefined}
        title={chapter?.title}
        tabIndex={-1}
        onPointerDown={seek}
        data-mini-track
        className="relative h-1.5 flex-1 cursor-pointer rounded-full"
      >
        <div
          data-mini-played
          className="h-full rounded-full"
          style={{ width: `${played * 100}%` }}
        />
        {duration
          ? state.chapters
              .filter((mark) => mark.start > 0 && mark.start < duration)
              .map((mark) => (
                <span
                  key={mark.start}
                  data-mini-chapter
                  className="absolute top-0 h-full w-0.5"
                  style={{ left: `${(mark.start / duration) * 100}%` }}
                />
              ))
          : null}
      </div>
      <span data-mini-muted className="w-9">
        {duration ? formatVideoTime(duration) : t('fleet.nowPlaying.live', 'Live')}
      </span>
    </div>
  )
}

function PlayButton({ state, send }: { state: MiniPlayerState; send: Send }): React.JSX.Element {
  const t = useTranslate()
  return (
    <MiniButton
      big
      label={
        state.paused ? t('fleet.nowPlaying.play', 'Play') : t('fleet.nowPlaying.pause', 'Pause')
      }
      onClick={() => send({ type: 'toggle' })}
    >
      {state.paused ? (
        <Play size={16} fill="currentColor" aria-hidden />
      ) : (
        <Pause size={16} fill="currentColor" aria-hidden />
      )}
    </MiniButton>
  )
}

export function MiniVideoBar({
  state,
  time,
  send,
  menuOpen,
  setMenuOpen
}: {
  state: MiniPlayerState
  time: number
  send: Send
  menuOpen: boolean
  setMenuOpen: (open: boolean) => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <div
      data-mini-player="video"
      data-mini-shell
      data-video-side={state.videoSide}
      className="flex h-full flex-col gap-1 p-2"
    >
      {menuOpen ? (
        <MiniMenu state={state} send={send} close={() => setMenuOpen(false)} />
      ) : (
        <>
          <div className="flex items-center gap-2">
            <Picture state={state} size={22} />
            <Title state={state} send={send} />
            <MiniButton
              label={t('fleet.miniPlayer.more', 'More')}
              onClick={() => setMenuOpen(true)}
            >
              <Ellipsis size={15} aria-hidden />
            </MiniButton>
            <MiniButton
              label={t('fleet.miniPlayer.close', 'Close the mini player')}
              onClick={() => send({ type: 'close' })}
            >
              <X size={15} aria-hidden />
            </MiniButton>
          </div>
          <Timeline state={state} time={time} send={send} />
          <div className="flex items-center justify-between">
            <div className="flex w-24 items-center gap-0.5">
              <MiniButton
                label={
                  state.muted
                    ? t('fleet.nowPlaying.unmute', 'Unmute')
                    : t('fleet.nowPlaying.mute', 'Mute')
                }
                onClick={() => send({ type: 'mute', muted: !state.muted })}
              >
                {state.muted ? (
                  <VolumeX size={15} aria-hidden />
                ) : (
                  <Volume2 size={15} aria-hidden />
                )}
              </MiniButton>
              {state.captions !== null ? (
                <MiniButton
                  label={t('fleet.miniPlayer.subtitles', 'Subtitles')}
                  on={state.captions}
                  onClick={() => send({ type: 'captions' })}
                >
                  <Captions size={15} aria-hidden />
                </MiniButton>
              ) : null}
            </div>
            <div className="flex items-center gap-1">
              <MiniButton
                label={t('fleet.miniPlayer.previous', 'Previous')}
                onClick={() => send({ type: 'previous' })}
              >
                <SkipBack size={15} aria-hidden />
              </MiniButton>
              <MiniButton
                skip
                label={t('fleet.nowPlaying.back', 'Back {{seconds}} seconds', { seconds: 10 })}
                onClick={() => send({ type: 'seekBy', seconds: -10 })}
              >
                <RotateCcw size={15} aria-hidden />
              </MiniButton>
              <PlayButton state={state} send={send} />
              <MiniButton
                skip
                label={t('fleet.nowPlaying.forward', 'Forward {{seconds}} seconds', {
                  seconds: 10
                })}
                onClick={() => send({ type: 'seekBy', seconds: 10 })}
              >
                <RotateCw size={15} aria-hidden />
              </MiniButton>
              <MiniButton
                label={t('fleet.nowPlaying.next', 'Next')}
                onClick={() => send({ type: 'next' })}
              >
                <SkipForward size={15} aria-hidden />
              </MiniButton>
            </div>
            <div className="flex w-24 items-center justify-end gap-0.5">
              <MiniButton
                label={t('fleet.miniPlayer.loop', 'Loop')}
                on={state.loop}
                onClick={() => send({ type: 'loop', on: !state.loop })}
              >
                <Repeat size={14} aria-hidden />
              </MiniButton>
              <button
                type="button"
                title={t('fleet.miniPlayer.speed', 'Speed')}
                onClick={() => setMenuOpen(true)}
                data-mini-chip
                className="rounded-full px-1.5 text-[11px] leading-5 tabular-nums"
              >
                {Math.round(state.rate * 100) / 100}×
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export function MiniSoundPill({
  state,
  send
}: {
  state: MiniPlayerState
  send: Send
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <div
      data-mini-player="audio"
      data-mini-shell
      className="flex h-full items-center gap-2 rounded-full py-1.5 pr-2 pl-1.5"
    >
      <Picture state={state} size={36} />
      <Title state={state} send={send} />
      <MiniButton
        label={t('fleet.miniPlayer.previous', 'Previous')}
        onClick={() => send({ type: 'previous' })}
      >
        <SkipBack size={15} aria-hidden />
      </MiniButton>
      <PlayButton state={state} send={send} />
      <MiniButton label={t('fleet.nowPlaying.next', 'Next')} onClick={() => send({ type: 'next' })}>
        <SkipForward size={15} aria-hidden />
      </MiniButton>
      <MiniButton
        label={t('fleet.miniPlayer.close', 'Close the mini player')}
        onClick={() => send({ type: 'close' })}
      >
        <X size={14} aria-hidden />
      </MiniButton>
    </div>
  )
}
