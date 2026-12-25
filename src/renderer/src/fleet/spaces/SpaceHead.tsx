import React from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import type { DashboardAgentRow } from '@/lib/agent-status/presentation/dashboard-agent-row'
import { OrcaMascot } from '../mascot/OrcaMascot'
import { SpaceSquare } from './SpaceIcon'
import { SpaceMenu } from './SpaceMenu'
import { SidebarBackdrop } from './SidebarBackdrop'
import { ActivityBadges, activityLabel } from './SpaceBadges'
import type { SpaceActivity } from './space-activity'
import type { SpaceInfo } from './space-data'
import { useSpaces } from './spaces-store'
import { activeChatFilter, type ChatFilterKind } from './space-chat-filter'
import { countChats } from './space-chat-list'

const DOT: Record<ChatFilterKind, string> = {
  working: 'bg-agent-working',
  'needs-you': 'bg-agent-question',
  done: 'bg-status-success'
}

/**
 * Forca fork: the top of the spaces sidebar, pinned while the list scrolls under it. The project's
 * name (its menu opens from the arrow or a right-click), a status line of its chats, and the Start box.
 * Each count filters the Chats list to those chats; a second click shows them all again.
 */
export function SpaceHead({
  space,
  spaceIds,
  chats,
  today,
  activity,
  children
}: {
  space: SpaceInfo
  spaceIds: readonly string[]
  chats: readonly DashboardAgentRow[]
  /** Today's chats: "done" counts only these, as the status badge did. */
  today: readonly DashboardAgentRow[]
  activity: SpaceActivity
  /** The Start box. */
  children?: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const filter = activeChatFilter(
    useSpaces((state) => state.chatFilter),
    space.id
  )
  const counts = countChats(chats)
  const done = countChats(today).done
  const parts: { kind: ChatFilterKind; count: number; label: string }[] = [
    {
      kind: 'working',
      count: counts.working,
      label: t('fleet.spaces.head.working', '{{count}} working', { count: counts.working })
    },
    {
      kind: 'needs-you',
      count: counts['needs-you'],
      label: t('fleet.spaces.head.needsYou', '{{count}} need you', {
        count: counts['needs-you']
      })
    },
    {
      kind: 'done',
      count: done,
      label: t('fleet.spaces.head.done', '{{count}} done today', { count: done })
    }
  ]
  const shown = parts.filter((part) => part.count > 0 || part.kind === filter)
  const toggle = (kind: ChatFilterKind): void =>
    useSpaces.getState().setChatFilter(filter === kind ? null : { space: space.id, kind })

  return (
    <div data-forca-space-head={space.id} className="relative isolate shrink-0 pt-1.5 pb-1">
      <SidebarBackdrop color={space.color} />
      <SpaceMenu space={space} spaceIds={spaceIds} className="px-1.5">
        {(openBelow) => (
          <div className="flex h-[30px] min-w-0 items-center gap-1 pe-1.5">
            <button
              type="button"
              data-forca-space-head-menu
              data-forca-space-project-button
              aria-haspopup="menu"
              aria-label={activityLabel(t, space.name, activity)}
              title={t('fleet.spaces.head.menu', 'Project menu')}
              onClick={(event) => openBelow(event.currentTarget)}
              className="flex h-full min-w-0 items-center gap-2 rounded-md ps-1.5 pe-1 text-left text-[14px] font-semibold text-foreground outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="relative shrink-0">
                <SpaceSquare space={space} size="row" />
                <ActivityBadges activity={activity} size="sm" />
              </span>
              <span className="min-w-0 truncate">{space.name}</span>
              <ChevronDown aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
            </button>
            <span className="flex-1" />
            {counts.working > 0 || done > 0 ? (
              <OrcaMascot
                key={counts.working > 0 ? `working-${counts.working}` : `done-${done}`}
                pose={counts.working > 0 ? 'working' : 'done'}
                size={22}
              />
            ) : null}
          </div>
        )}
      </SpaceMenu>
      <div
        data-forca-space-status-line
        className="flex min-h-5 min-w-0 flex-wrap items-center gap-x-1 px-3.5 pb-1 text-[11.5px] text-muted-foreground"
      >
        {shown.length === 0 ? (
          <span>{t('fleet.spaces.head.quiet', 'No chats running')}</span>
        ) : (
          shown.map((part, index) => (
            <React.Fragment key={part.kind}>
              {index > 0 ? <span aria-hidden>·</span> : null}
              <button
                type="button"
                data-forca-space-status-part={part.kind}
                aria-pressed={filter === part.kind}
                title={
                  filter === part.kind
                    ? t('fleet.spaces.head.showAll', 'Show all chats')
                    : t('fleet.spaces.head.showOnly', 'Show only these chats')
                }
                onClick={() => toggle(part.kind)}
                className={cn(
                  'flex items-center gap-1 rounded px-0.5 whitespace-nowrap outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
                  part.kind === 'needs-you' && part.count > 0 && 'text-agent-question-text',
                  filter === part.kind && 'bg-accent text-foreground ring-1 ring-border'
                )}
              >
                <span aria-hidden className={cn('size-1.5 rounded-full', DOT[part.kind])} />
                {part.label}
              </button>
            </React.Fragment>
          ))
        )}
      </div>
      {children}
    </div>
  )
}
