import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LayoutGrid } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { useShortcutKeyComboDetails } from '@/lib/keyboard/useShortcutLabel'
import { useSpaces } from './spaces-store'
import type { SpaceId } from './spaces-model'
import { useDock, type SpaceInfo, type SpaceRows } from './space-data'
import { NO_ACTIVITY, badgeText, outsideDock, type SpaceActivity } from './space-activity'
import { ActivityBadges, activityLabel } from './SpaceBadges'
import { SpacePeek } from './SpacePeek'
import { SpaceSquare } from './SpaceIcon'
import { SpaceMenu } from './SpaceMenu'
import { useDockClearance } from './use-dock-clearance'
import { useDockDrag, useDockPreview, useSpaceDraggable } from './SpaceDragContext'
import {
  QuietLinkDot,
  openSpaceAtLinks,
  quietLinkLabel,
  quietOutside,
  useQuietLinkCounts,
  useSeeQuietLinks
} from '../link-routing/QuietLinkDot'
import { usePlayingSpaces } from '../now-playing/use-playing-spaces'
import { useFailingSpaces, useMailSpaces } from '../reading/site-themes/social/MailUnread'
import '../now-playing/now-playing.css'

let pointer: { x: number; y: number } | null = null
let following = false

/** Where the pointer last was, for the peek's check below. Installed once, kept for the window. */
function followPointer(): void {
  if (following) {
    return
  }
  following = true
  const note = (event: MouseEvent): void => {
    pointer = { x: event.clientX, y: event.clientY }
  }
  window.addEventListener('pointermove', note, { capture: true, passive: true })
  window.addEventListener('mousemove', note, { capture: true, passive: true })
}

/**
 * A peek opens only for a square under the pointer or with keyboard focus. After a drag the
 * squares move under a still pointer, and a hover timer could otherwise open a peek nobody asked for.
 */
function pointerOrKeyboardOn(element: HTMLElement | null): boolean {
  if (!element) {
    return false
  }
  if (element.matches(':focus-visible')) {
    return true
  }
  const box = element.getBoundingClientRect()
  return Boolean(
    pointer &&
    pointer.x >= box.left &&
    pointer.x <= box.right &&
    pointer.y >= box.top &&
    pointer.y <= box.bottom
  )
}

function DockSquare({
  space,
  index,
  on,
  activity,
  links,
  playing,
  mail,
  failing,
  rows,
  spaceIds,
  digitPrefix,
  placeholder
}: {
  space: SpaceInfo
  digitPrefix: string
  /** Where the dragged project would land: drawn faint, in its new slot. */
  placeholder: boolean
  index: number
  on: boolean
  activity: SpaceActivity
  /** Links that landed here quietly (link routing step 6); a click opens the newest. */
  links: number
  /** Something plays in this space now (media-player.md step 3). */
  playing: boolean
  /** A Gmail page here has unread mail (essential-sites.md step 6). */
  mail: boolean
  /** A pull request page here has a failed check (essential-sites.md step 7). */
  failing: boolean
  rows: SpaceRows
  spaceIds: readonly string[]
}): React.JSX.Element {
  const t = useTranslate()
  const key = index >= 0 && index < 9 && digitPrefix ? `${digitPrefix}${index + 1}` : ''
  const draggable = useSpaceDraggable(space, 'dock')
  const dragging = useDockDrag((state) => state.drag !== null)
  const [peek, setPeek] = useState(false)
  const buttonRef = useRef<HTMLButtonElement | null>(null)
  const linksLabel = quietLinkLabel(t, links)
  useEffect(followPointer, [])
  // A drag closes the peek; it opens again only on a new hover.
  useEffect(() => {
    if (dragging) {
      setPeek(false)
    }
  }, [dragging])
  return (
    <HoverCard
      openDelay={450}
      closeDelay={80}
      open={peek && !dragging}
      onOpenChange={(next) =>
        setPeek(next && !useDockDrag.getState().drag && pointerOrKeyboardOn(buttonRef.current))
      }
    >
      <SpaceMenu space={space} spaceIds={spaceIds} className="shrink-0">
        <HoverCardTrigger asChild>
          <button
            ref={(node) => {
              draggable.ref(node)
              buttonRef.current = node
            }}
            {...draggable.listeners}
            type="button"
            data-forca-space-dock-square={space.id}
            data-placeholder={placeholder ? 'true' : undefined}
            aria-label={[
              activityLabel(t, space.name, activity),
              linksLabel,
              playing ? t('fleet.nowPlaying.spacePlaying', 'something plays here') : '',
              mail ? t('fleet.siteTheme.social.spaceMail', 'unread mail here') : '',
              failing ? t('fleet.siteTheme.social.spaceChecks', 'a check failed here') : ''
            ]
              .filter(Boolean)
              .join(', ')}
            aria-current={on ? 'true' : undefined}
            title={key ? `${space.name}  ${key}` : space.name}
            onClick={() => openSpaceAtLinks(space.id)}
            className={cn(
              // Every square keeps its full colour; the ring alone marks the current space.
              'relative shrink-0 touch-none rounded-[7px] outline-none focus-visible:ring-2 focus-visible:ring-ring',
              on && 'ring-2 ring-foreground ring-offset-2 ring-offset-worktree-sidebar',
              placeholder &&
                'opacity-35 outline-1 outline-offset-2 outline-foreground/50 outline-dashed'
            )}
          >
            <SpaceSquare space={space} />
            <ActivityBadges activity={activity} />
            <QuietLinkDot count={links} />
            {mail || failing ? (
              <span
                aria-hidden
                data-forca-space-mail={mail ? '' : undefined}
                data-forca-space-checks={failing ? '' : undefined}
                className="pointer-events-none absolute -top-1 left-1/2 size-[7px] -translate-x-1/2 rounded-full bg-[#d93025] ring-2 ring-worktree-sidebar"
              />
            ) : null}
            {playing ? (
              <span
                data-forca-space-playing
                data-forca-now-playing-dot
                className="ring-2 ring-worktree-sidebar"
              />
            ) : null}
          </button>
        </HoverCardTrigger>
      </SpaceMenu>
      <HoverCardContent side="top" align="start" className="w-[340px] max-w-[360px] p-2">
        <SpacePeek space={space} rows={rows} onDone={() => setPeek(false)} />
      </HoverCardContent>
    </HoverCard>
  )
}

/** The dock at the bottom of the sidebar: pinned spaces, then busy ones; "All" opens the sheet. */
/** The dock squares fully in view; the rest are scrolled away in a narrow sidebar. */
function useSquaresInView(order: readonly SpaceId[]): {
  ref: React.RefObject<HTMLDivElement | null>
  inView: readonly SpaceId[]
} {
  const ref = useRef<HTMLDivElement | null>(null)
  const [inView, setInView] = useState<readonly SpaceId[]>([])
  const key = order.join('|')
  useLayoutEffect(() => {
    const box = ref.current
    if (!box) {
      return
    }
    const measure = (): void => {
      const outer = box.getBoundingClientRect()
      const ids = [...box.querySelectorAll<HTMLElement>('[data-forca-space-dock-square]')]
        .filter((square) => {
          const rect = square.getBoundingClientRect()
          return rect.left >= outer.left - 1 && rect.right <= outer.right + 1
        })
        .map((square) => square.dataset.forcaSpaceDockSquare ?? '')
      setInView((previous) => (previous.join('|') === ids.join('|') ? previous : ids))
    }
    measure()
    box.addEventListener('scroll', measure, { passive: true })
    const observer = new ResizeObserver(measure)
    observer.observe(box)
    return () => {
      box.removeEventListener('scroll', measure)
      observer.disconnect()
    }
  }, [key])
  return { ref, inView }
}

function CountBadge({
  count,
  className,
  ...rest
}: {
  count: number
  className: string
} & React.HTMLAttributes<HTMLSpanElement>): React.JSX.Element | null {
  const text = badgeText(count)
  return text ? (
    <span
      aria-hidden
      {...rest}
      className={cn(
        'grid h-3.5 min-w-3.5 place-items-center rounded-full px-[3px] text-[9px] leading-none font-semibold tabular-nums',
        className
      )}
    >
      {text}
    </span>
  ) : null
}

export function SpaceDock({
  spaces,
  rows,
  shown,
  activity
}: {
  spaces: readonly SpaceInfo[]
  rows: SpaceRows
  shown: string | null
  activity: ReadonlyMap<SpaceId, SpaceActivity>
}): React.JSX.Element {
  const t = useTranslate()
  useSeeQuietLinks()
  const dockRef = useRef<HTMLDivElement>(null)
  useDockClearance(dockRef)
  const links = useQuietLinkCounts()
  const playingSpaces = usePlayingSpaces()
  const mailSpaces = useMailSpaces()
  const failingSpaces = useFailingSpaces()
  const saved = useDock(rows)
  const preview = useDockPreview(saved)
  const spaceIds = spaces.map((space) => space.id)
  const { ref: squaresRef, inView } = useSquaresInView(preview.order)
  // Busy projects join the dock, so what it does not show is what is scrolled out of view.
  const outside = outsideDock(activity, inView)
  const outsideLinks = quietOutside(links, inView)
  const outsideParts = [
    outside.working > 0
      ? t('fleet.spaces.allWorking', '{{count}} agents working', {
          count: outside.working,
          defaultValue_one: '{{count}} agent working'
        })
      : null,
    outside.waiting > 0
      ? t('fleet.spaces.allWaiting', '{{count}} chats waiting', {
          count: outside.waiting,
          defaultValue_one: '{{count}} chat waiting'
        })
      : null,
    quietLinkLabel(t, outsideLinks)
  ].filter(Boolean)
  const allTitle =
    outsideParts.length > 0
      ? t('fleet.spaces.allOutside', '{{what}} in projects not shown in the dock', {
          what: outsideParts.join(t('fleet.spaces.and', ' and '))
        })
      : t('fleet.spaces.allSpaces', 'All spaces')
  const digitPrefix = (
    useShortcutKeyComboDetails('workspace.selectByIndex')[0]?.keys.slice(0, -1) ?? []
  ).join('')
  return (
    <div
      ref={dockRef}
      data-forca-space-dock
      data-drop={preview.incoming ? 'true' : undefined}
      className={cn(
        'flex shrink-0 items-center gap-2 border-t border-sidebar-border px-2.5 pt-2.5 pb-2.5 transition-colors',
        preview.incoming && 'bg-accent/60'
      )}
    >
      <div
        ref={squaresRef}
        className="flex min-w-0 items-center gap-2 overflow-x-auto py-2 ps-1.5 pe-2 scrollbar-none"
      >
        {preview.order.map((id) => {
          const space = spaces.find((entry) => entry.id === id)
          return space ? (
            <DockSquare
              key={id}
              space={space}
              index={saved.indexOf(id)}
              placeholder={id === preview.dragged}
              on={id === shown}
              activity={activity.get(id) ?? NO_ACTIVITY}
              links={links.get(id) ?? 0}
              playing={playingSpaces.has(id)}
              mail={mailSpaces.has(id)}
              failing={failingSpaces.has(id)}
              rows={rows}
              spaceIds={spaceIds}
              digitPrefix={digitPrefix}
            />
          ) : null
        })}
      </div>
      <button
        type="button"
        data-forca-space-all-button
        title={allTitle}
        aria-label={`${t('fleet.spaces.allCount', 'All {{count}}', { count: spaces.length })}. ${allTitle}`}
        onClick={() => useSpaces.getState().setSheetOpen(true)}
        className="ms-auto flex h-6 shrink-0 items-center gap-1 rounded-md px-1.5 text-[11.5px] whitespace-nowrap text-muted-foreground hover:bg-accent/60 hover:text-foreground"
      >
        <LayoutGrid aria-hidden className="size-3.5" />
        {t('fleet.spaces.allCount', 'All {{count}}', { count: spaces.length })}
        <CountBadge
          count={outside.working}
          data-forca-space-all-working={outside.working}
          className="bg-blue-500 text-white"
        />
        <CountBadge
          count={outside.waiting}
          data-forca-space-all-waiting={outside.waiting}
          className="bg-agent-question text-black"
        />
        <CountBadge
          count={outsideLinks}
          data-forca-space-all-links={outsideLinks}
          className="bg-foreground text-background"
        />
      </button>
    </div>
  )
}
