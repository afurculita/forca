// Forca fork: the mini player's ⋯ menu (fleet/plans/media-player.md, step 4): speed, subtitles,
// loop, skip sponsors, always on top, the YouTube panel and quality.
import type React from 'react'
import { ArrowLeft } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import {
  MINI_PLAYER_RATES,
  type MiniPlayerState
} from '../../../../shared/fleet/mini-player/mini-player'
import { MiniButton, type Send } from './MiniPlayerParts'

function Chip({
  on,
  onClick,
  children
}: {
  on: boolean
  onClick: () => void
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      data-mini-chip
      className={cn('shrink-0 rounded-full px-2 text-[11px] leading-5')}
    >
      {children}
    </button>
  )
}

/** The ⋯ menu, shown in the bar's place: the window is only as big as the bar. */
export function MiniMenu({
  state,
  send,
  close
}: {
  state: MiniPlayerState
  send: Send
  close: () => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <div data-mini-player-menu className="flex h-full flex-col justify-between gap-1">
      <div className="flex items-center gap-1 overflow-x-auto">
        <MiniButton label={t('fleet.miniPlayer.back', 'Back')} onClick={close}>
          <ArrowLeft size={14} aria-hidden />
        </MiniButton>
        <span data-mini-muted className="mr-1 text-[11px]">
          {t('fleet.miniPlayer.speed', 'Speed')}
        </span>
        {MINI_PLAYER_RATES.map((rate) => (
          <Chip
            key={rate}
            on={Math.abs(state.rate - rate) < 0.01}
            onClick={() => send({ type: 'rate', rate })}
          >
            {rate}×
          </Chip>
        ))}
      </div>
      <div className="flex items-center gap-1 overflow-x-auto">
        {state.captions !== null ? (
          <Chip on={state.captions} onClick={() => send({ type: 'captions' })}>
            {t('fleet.miniPlayer.subtitles', 'Subtitles')}
          </Chip>
        ) : null}
        <Chip on={state.loop} onClick={() => send({ type: 'loop', on: !state.loop })}>
          {t('fleet.miniPlayer.loop', 'Loop')}
        </Chip>
        {state.skipSponsors !== null ? (
          <Chip
            on={state.skipSponsors}
            onClick={() => send({ type: 'skipSponsors', on: !state.skipSponsors })}
          >
            {t('fleet.miniPlayer.skipSponsors', 'Skip sponsors')}
          </Chip>
        ) : null}
        <Chip
          on={state.alwaysOnTop}
          onClick={() => send({ type: 'alwaysOnTop', on: !state.alwaysOnTop })}
        >
          {t('fleet.miniPlayer.onTop', 'Always on top')}
        </Chip>
      </div>
      <div className="flex items-center gap-1 overflow-x-auto">
        {state.qualities.length > 0 ? (
          <span data-mini-muted className="mr-1 text-[11px]">
            {t('fleet.miniPlayer.quality', 'Quality')}
          </span>
        ) : null}
        {state.qualities.map((level) => (
          <Chip
            key={level}
            on={state.quality === level}
            onClick={() => send({ type: 'quality', level })}
          >
            {qualityName(level)}
          </Chip>
        ))}
        {state.skipSponsors !== null ? (
          <span className="ml-auto shrink-0">
            <Chip on={false} onClick={() => send({ type: 'openPanel' })}>
              {t('fleet.miniPlayer.panel', 'YouTube panel')}
            </Chip>
          </span>
        ) : null}
      </div>
    </div>
  )
}

/** YouTube's quality names ("hd1080") as people say them ("1080p"). */
export function qualityName(level: string): string {
  const named: Record<string, string> = {
    highres: '4320p',
    hd2880: '2880p',
    hd2160: '2160p',
    hd1440: '1440p',
    hd1080: '1080p',
    hd720: '720p',
    large: '480p',
    medium: '360p',
    small: '240p',
    tiny: '144p'
  }
  return named[level] ?? level
}
