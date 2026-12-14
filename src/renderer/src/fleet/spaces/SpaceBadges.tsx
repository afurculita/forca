import React from 'react'
import { cn } from '@/lib/class-names'
import type { useTranslate } from '@/i18n/use-translate'
import { badgeText, type SpaceActivity } from './space-activity'

type Translate = ReturnType<typeof useTranslate>

const BADGE =
  'pointer-events-none absolute grid place-items-center rounded-full leading-none font-semibold tabular-nums ring-worktree-sidebar'

// `sm` for the tree's small row icons, so three badges still leave the icon visible.
const SIZE = {
  md: {
    box: 'h-3.5 min-w-3.5 px-[3px] text-[9px] ring-2',
    top: '-top-1.5',
    bottom: '-bottom-1.5',
    right: '-right-1.5',
    left: '-left-1.5'
  },
  sm: {
    box: 'h-3 min-w-3 px-[2px] text-[8px] ring-[1.5px]',
    top: '-top-1',
    bottom: '-bottom-1',
    right: '-right-1',
    left: '-left-1'
  }
} as const

/**
 * Forca fork: the counts on a project's icon, the same on dock squares, tree rows and sheet cards.
 * Top right, orange: chats waiting for you. Bottom right, blue: agents working. Bottom left,
 * grey: tasks in progress. A zero hides its badge; above 9 shows "9+". Put it inside a
 * `relative` box around the icon; the label on the button says the same in words.
 */
export function ActivityBadges({
  activity,
  size = 'md',
  className
}: {
  activity: SpaceActivity
  size?: keyof typeof SIZE
  /** For the ring around each badge: the colour of the surface under the icon. */
  className?: string
}): React.JSX.Element {
  const waiting = badgeText(activity.waiting)
  const working = badgeText(activity.working)
  const tasks = badgeText(activity.tasks)
  const at = SIZE[size]
  return (
    <>
      {waiting ? (
        <span
          aria-hidden
          data-forca-space-waiting={activity.waiting}
          className={cn(BADGE, at.box, at.top, at.right, 'bg-agent-question text-black', className)}
        >
          {waiting}
        </span>
      ) : null}
      {working ? (
        <span
          aria-hidden
          data-forca-space-working={activity.working}
          className={cn(BADGE, at.box, at.bottom, at.right, 'bg-blue-500 text-white', className)}
        >
          {working}
        </span>
      ) : null}
      {tasks ? (
        <span
          aria-hidden
          data-forca-space-tasks={activity.tasks}
          className={cn(
            BADGE,
            at.box,
            at.bottom,
            at.left,
            'bg-muted-foreground text-background',
            className
          )}
        >
          {tasks}
        </span>
      ) : null}
    </>
  )
}

/** "billing: 2 agents working, 1 needs you, 3 tasks in progress", or just the name when quiet. */
export function activityLabel(t: Translate, name: string, activity: SpaceActivity): string {
  const parts = [
    activity.working > 0
      ? t('fleet.spaces.activity.working', '{{count}} agents working', {
          count: activity.working,
          defaultValue_one: '{{count}} agent working'
        })
      : null,
    activity.waiting > 0
      ? t('fleet.spaces.activity.waiting', '{{count}} needs you', { count: activity.waiting })
      : null,
    activity.tasks > 0
      ? t('fleet.spaces.activity.tasks', '{{count}} tasks in progress', {
          count: activity.tasks,
          defaultValue_one: '{{count}} task in progress'
        })
      : null
  ].filter(Boolean)
  return parts.length > 0 ? `${name}: ${parts.join(', ')}` : name
}
