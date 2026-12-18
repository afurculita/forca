// Forca fork: the rail's "now playing" picture (fleet/plans/media-player.md, step 2, decided 1b
// B+A). It shows only while something plays or is paused: the video's picture (or the site's
// icon) inside a ring that fills as it plays. Hover opens the card with controls; a click opens
// the space, the tab and the page. With only a Focus sound playing, it shows that sound and its
// session's time, and a click opens Focus (step 5, 2C).
import React from 'react'
import { CloudRain } from 'lucide-react'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { useTranslate } from '@/i18n/use-translate'
import { focusPhaseProgress } from '../../../../shared/fleet/focus/focus-session'
import { useFocus } from '../focus/focus-store'
import { useFocusNow } from '../focus/use-focus-now'
import { playedFraction, topNowPlaying } from './now-playing-model'
import { openNowPlaying } from './now-playing-open'
import { useNowPlaying } from './now-playing-store'
import { NowPlayingStack } from './NowPlayingStack'
import { useFocusSoundNow } from './FocusSoundCard'
import { NowPlayingPicture } from './NowPlayingPicture'
import './now-playing.css'

const RING_RADIUS = 12.5

function openFocus(): boolean {
  useFocus.getState().setPopoverOpen(true)
  return true
}
const RING_LENGTH = 2 * Math.PI * RING_RADIUS

export function ForcaNowPlayingRailButton(): React.JSX.Element | null {
  const t = useTranslate()
  const byPage = useNowPlaying((state) => state.byPage)
  const entry = React.useMemo(() => topNowPlaying(byPage), [byPage])
  const focus = useFocusSoundNow()
  const now = useFocusNow()
  const [open, setOpen] = React.useState(false)
  if (!entry && !focus) {
    return null
  }
  const picture = entry ? (entry.artwork ?? entry.faviconUrl) : null
  const title = entry ? entry.title || entry.url : t('fleet.nowPlaying.focusSound', 'Focus sound')
  const paused = entry ? entry.paused : (focus?.paused ?? false)
  const played = entry ? playedFraction(entry) : focus ? focusPhaseProgress(focus.session, now) : 0
  return (
    <HoverCard open={open} onOpenChange={setOpen} openDelay={120} closeDelay={250}>
      <HoverCardTrigger asChild>
        <button
          type="button"
          // Why the rail attribute: arrow keys move through the rail's buttons by it.
          data-app-rail-item="nowPlaying"
          data-now-playing-rail
          data-paused={paused ? 'true' : 'false'}
          tabIndex={-1}
          aria-label={
            paused
              ? t('fleet.nowPlaying.railPaused', 'Paused: {{title}}. Open it', { title })
              : t('fleet.nowPlaying.railPlaying', 'Playing: {{title}}. Open it', { title })
          }
          onClick={() => {
            if (entry ? openNowPlaying(entry) : openFocus()) {
              setOpen(false)
            }
          }}
          data-forca-now-playing
          className="relative flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-muted-foreground"
        >
          <svg data-forca-now-playing-ring viewBox="0 0 28 28" aria-hidden>
            <circle data-track cx="14" cy="14" r={RING_RADIUS} />
            <circle
              data-played
              cx="14"
              cy="14"
              r={RING_RADIUS}
              strokeDasharray={RING_LENGTH}
              strokeDashoffset={RING_LENGTH * (1 - played)}
            />
          </svg>
          {entry ? (
            <NowPlayingPicture
              src={picture}
              className="size-[19px] rounded-full object-cover"
              iconSize={13}
            />
          ) : (
            <CloudRain size={13} aria-hidden />
          )}
        </button>
      </HoverCardTrigger>
      <HoverCardContent side="right" align="end" className="w-72">
        <NowPlayingStack onOpened={() => setOpen(false)} />
      </HoverCardContent>
    </HoverCard>
  )
}
