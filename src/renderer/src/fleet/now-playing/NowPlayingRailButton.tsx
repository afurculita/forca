// Forca fork: the rail's "now playing" picture (fleet/plans/media-player.md, step 2, decided 1b
// B+A). It shows only while something plays or is paused: the video's picture (or the site's
// icon) inside a ring that fills as it plays. Hover opens the card with controls; a click opens
// the space, the tab and the page.
import React from 'react'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { useTranslate } from '@/i18n/use-translate'
import { playedFraction, topNowPlaying } from './now-playing-model'
import { openNowPlaying } from './now-playing-open'
import { useNowPlaying } from './now-playing-store'
import { NowPlayingCard } from './NowPlayingCard'
import { NowPlayingPicture } from './NowPlayingPicture'
import './now-playing.css'

const RING_RADIUS = 12.5
const RING_LENGTH = 2 * Math.PI * RING_RADIUS

export function ForcaNowPlayingRailButton(): React.JSX.Element | null {
  const t = useTranslate()
  const byPage = useNowPlaying((state) => state.byPage)
  const entry = React.useMemo(() => topNowPlaying(byPage), [byPage])
  const [open, setOpen] = React.useState(false)
  if (!entry) {
    return null
  }
  const picture = entry.artwork ?? entry.faviconUrl
  const title = entry.title || entry.url
  return (
    <HoverCard open={open} onOpenChange={setOpen} openDelay={120} closeDelay={250}>
      <HoverCardTrigger asChild>
        <button
          type="button"
          // Why the rail attribute: arrow keys move through the rail's buttons by it.
          data-app-rail-item="nowPlaying"
          data-now-playing-rail
          data-paused={entry.paused ? 'true' : 'false'}
          tabIndex={-1}
          aria-label={
            entry.paused
              ? t('fleet.nowPlaying.railPaused', 'Paused: {{title}}. Open it', { title })
              : t('fleet.nowPlaying.railPlaying', 'Playing: {{title}}. Open it', { title })
          }
          onClick={() => {
            if (openNowPlaying(entry)) {
              setOpen(false)
            }
          }}
          className="forca-now-playing relative flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-muted-foreground"
        >
          <svg className="forca-now-playing-ring" viewBox="0 0 28 28" aria-hidden>
            <circle className="track" cx="14" cy="14" r={RING_RADIUS} />
            <circle
              className="played"
              cx="14"
              cy="14"
              r={RING_RADIUS}
              strokeDasharray={RING_LENGTH}
              strokeDashoffset={RING_LENGTH * (1 - playedFraction(entry))}
            />
          </svg>
          <NowPlayingPicture
            src={picture}
            className="size-[19px] rounded-full object-cover"
            iconSize={13}
          />
        </button>
      </HoverCardTrigger>
      <HoverCardContent side="right" align="end" className="w-72">
        <NowPlayingCard entry={entry} onOpened={() => setOpen(false)} />
      </HoverCardContent>
    </HoverCard>
  )
}
