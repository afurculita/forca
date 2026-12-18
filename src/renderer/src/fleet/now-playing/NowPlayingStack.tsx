// Forca fork: two or more things at once (fleet/plans/media-player.md, step 5, 4A). The card for
// the newest sound is on top; the next one peeks out above it. A click on that edge, or a scroll
// over the card, flips between them. The Focus sound (2C) is one of the cards.
import React from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { FOCUS_STACK_KEY, flipStack, shownStackKey, stackKeys } from './now-playing-model'
import { useNowPlaying } from './now-playing-store'
import { FocusSoundCard, soundName, useFocusSoundNow } from './FocusSoundCard'
import { NowPlayingCard } from './NowPlayingCard'

/** One flip per scroll gesture, not one per wheel event. */
const FLIP_GAP_MS = 300

export function NowPlayingStack({ onOpened }: { onOpened: () => void }): React.JSX.Element | null {
  const t = useTranslate()
  const byPage = useNowPlaying((state) => state.byPage)
  const focus = useFocusSoundNow()
  const focusPlaying = focus !== null
  const keys = React.useMemo(() => stackKeys(byPage, focusPlaying), [byPage, focusPlaying])
  const [picked, setPicked] = React.useState<string | null>(null)
  const lastFlip = React.useRef(0)
  const shown = shownStackKey(keys, picked)
  if (!shown) {
    return null
  }
  const flip = (step: 1 | -1): void => setPicked(flipStack(keys, shown, step))
  const nextKey = keys.length > 1 ? flipStack(keys, shown, 1) : null
  const nextTitle =
    nextKey === FOCUS_STACK_KEY
      ? focus
        ? soundName(t, focus.session.sound)
        : t('fleet.nowPlaying.focusSound', 'Focus sound')
      : nextKey
        ? byPage[nextKey]?.title || byPage[nextKey]?.url || ''
        : ''
  const entry = shown === FOCUS_STACK_KEY ? null : (byPage[shown] ?? null)
  return (
    <div
      data-now-playing-stack
      data-now-playing-count={keys.length}
      className="flex flex-col"
      onWheel={(event) => {
        if (keys.length < 2 || Math.abs(event.deltaY) < 4) {
          return
        }
        const now = Date.now()
        if (now - lastFlip.current < FLIP_GAP_MS) {
          return
        }
        lastFlip.current = now
        flip(event.deltaY > 0 ? 1 : -1)
      }}
    >
      {nextKey ? (
        <button
          type="button"
          data-now-playing-peek
          onClick={() => flip(1)}
          title={t('fleet.nowPlaying.showNext', 'Show the next one')}
          className="mx-2 -mt-1 mb-2 truncate rounded-md border border-border bg-muted/60 px-2 py-1 text-left text-[11px] text-muted-foreground opacity-80 outline-none hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring"
        >
          {keys.length > 2
            ? t('fleet.nowPlaying.peekMore', '{{title}} · +{{count}} more', {
                title: nextTitle,
                count: keys.length - 2
              })
            : nextTitle}
        </button>
      ) : null}
      {entry ? (
        <NowPlayingCard entry={entry} onOpened={onOpened} />
      ) : focus ? (
        <FocusSoundCard session={focus.session} paused={focus.paused} onOpened={onOpened} />
      ) : null}
    </div>
  )
}
