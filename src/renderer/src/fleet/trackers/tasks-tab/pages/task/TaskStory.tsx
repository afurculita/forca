// Forca fork (FOR-545): the task's story: one timeline of everything that happened on it, each with
// who did it and when, filter chips, and the comment box at the end.
import { useState } from 'react'
import type React from 'react'
import { CommentMarkdownAsync } from '@/components/comment-markdown/comment-markdown-lazy'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { FleetGoal } from '../../../../../../../shared/fleet/trackers/goal-types'
import type { TaskStatus } from '../../../../../../../shared/fleet/trackers/tracker-types'
import { actorName, formatWhen } from '../../ui/task-glyphs'
import { ChatCard, LinesChanged, SectionLabel } from './task-page-parts'
import { statusLabel, type PlanFacts } from './task-page-model'
import { STORY_FILTERS, storyGroup, type StoryEntry, type StoryFilter } from './task-story-entry'
import { CommentBox, EntryIcon } from './TaskStoryBits'

export type StoryContext = {
  statuses: readonly TaskStatus[]
  goals: readonly FleetGoal[]
  plan: PlanFacts | null
  onOpenTask: (key: string) => void
  onOpenChat: (sessionId: string) => void
}

const FILTER_LABELS: Record<StoryFilter, [string, string]> = {
  all: ['fleet.story.all', 'All'],
  chats: ['fleet.story.chats', 'Chats'],
  commits: ['fleet.story.commits', 'Commits'],
  decisions: ['fleet.story.decisions', 'Decisions'],
  comments: ['fleet.story.comments', 'Comments']
}

const whoText = (actor: StoryEntry['actor'], opens = false) => {
  const name = actorName(actor)
  return name === 'You' && !opens ? 'you' : name
}

const Who = ({ entry, opens = false }: { entry: StoryEntry; opens?: boolean }) => (
  <span className="font-medium text-foreground">{whoText(entry.actor, opens)}</span>
)

function KeyLink({ value, onOpen }: { value: string; onOpen: (key: string) => void }) {
  return (
    <button
      type="button"
      className="font-mono text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      onClick={() => onOpen(value)}
    >
      {value}
    </button>
  )
}

function EntryBody({ entry, ctx }: { entry: StoryEntry; ctx: StoryContext }): React.JSX.Element {
  const t = useTranslate()
  const sub = 'mt-0.5 text-xs text-muted-foreground'
  switch (entry.kind) {
    case 'created':
      return (
        <>
          {t('fleet.story.created', 'Created by')} <Who entry={entry} />
          {ctx.plan?.phase
            ? ` ${t('fleet.story.asPhase', 'as phase {{n}} of {{plan}}', {
                n: ctx.plan.phase,
                plan: ctx.plan.goal.name
              })}`
            : ''}
        </>
      )
    case 'status': {
      const to = statusLabel(entry.to, ctx.statuses)
      return (
        <>
          {entry.move === 'started' ? (
            <>
              {t('fleet.story.started', 'Started by')} <Who entry={entry} />
            </>
          ) : entry.move === 'tidy' ? (
            <>
              <Who entry={entry} opens /> {t('fleet.story.tidy', 'moved it back to {{to}}', { to })}
              <div className={sub}>
                {t('fleet.story.tidyWhy', 'No chat worked on it for a day.')}
              </div>
            </>
          ) : (
            <>
              <Who entry={entry} opens />{' '}
              {entry.from
                ? t('fleet.story.moved', 'moved it from {{from}} to {{to}}', {
                    from: statusLabel(entry.from, ctx.statuses),
                    to
                  })
                : t('fleet.story.movedTo', 'moved it to {{to}}', { to })}
            </>
          )}
          {entry.chat ? (
            <ChatCard
              className="mt-1.5"
              sessionId={entry.chat.sessionId}
              chat={entry.chat.facts}
              onOpen={ctx.onOpenChat}
            />
          ) : null}
        </>
      )
    }
    case 'chat':
      return (
        <>
          {entry.chat.nth > 1
            ? t('fleet.story.chatN', 'Chat {{n}} by', { n: entry.chat.nth })
            : t('fleet.story.chat', 'Chat by')}{' '}
          <Who entry={entry} />
          <ChatCard
            className="mt-1.5"
            sessionId={entry.chat.sessionId}
            chat={entry.chat.facts}
            onOpen={ctx.onOpenChat}
          />
        </>
      )
    case 'asked':
      return (
        <>
          {entry.child ? (
            <>
              {t('fleet.story.asked', 'Asked:')}{' '}
              <span className="font-medium text-foreground">{entry.child.title}</span>{' '}
              <KeyLink value={entry.child.key} onOpen={ctx.onOpenTask} />
            </>
          ) : (
            <>
              {t('fleet.story.askedBy', 'Asked by')} <Who entry={entry} />
            </>
          )}
          {entry.answer ? (
            <div className={sub}>
              → {whoText(entry.answer.actor)} {t('fleet.story.chose', 'chose')}{' '}
              <span className="font-medium text-foreground">
                {entry.answer.option ?? entry.answer.text}
              </span>{' '}
              · {formatWhen(entry.answer.at)}
            </div>
          ) : entry.child ? (
            <div className={cn(sub, 'text-status-warning-text')}>
              {t('fleet.story.waitsAnswer', 'Waits for an answer')}
            </div>
          ) : null}
        </>
      )
    case 'answered':
      return (
        <>
          {t('fleet.story.answered', 'Answered by')} <Who entry={entry} />:{' '}
          <span className="font-medium text-foreground">{entry.option ?? entry.text}</span>
        </>
      )
    case 'check':
      return (
        <>
          {entry.child ? (
            <>
              {t('fleet.story.check', 'Check:')}{' '}
              <span className="font-medium text-foreground">{entry.child.title}</span>{' '}
              <KeyLink value={entry.child.key} onOpen={ctx.onOpenTask} />
            </>
          ) : entry.outcome === 'passed' ? (
            <>
              {t('fleet.story.checkPassed', 'Check passed by')} <Who entry={entry} />
            </>
          ) : (
            <>
              {t('fleet.story.checkFailed', 'Check failed for')} <Who entry={entry} />
            </>
          )}
          {entry.child ? (
            <div className={sub}>
              {entry.outcome
                ? entry.outcome === 'passed'
                  ? t('fleet.story.passed', 'passed')
                  : t('fleet.story.failed', 'failed')
                : t('fleet.story.notRun', 'not run yet')}
              {entry.note ? ` · ${entry.note}` : ''}
            </div>
          ) : entry.note ? (
            <div className={sub}>{entry.note}</div>
          ) : null}
        </>
      )
    case 'follow-up':
      return (
        <>
          {t('fleet.story.followUp', 'Follow-up made:')}{' '}
          <span className="font-medium text-foreground">{entry.title ?? entry.child}</span>{' '}
          <KeyLink value={entry.child} onOpen={ctx.onOpenTask} />
        </>
      )
    case 'commits':
      return (
        <>
          {entry.commits.length === 1
            ? t('fleet.story.oneCommit', '1 commit')
            : t('fleet.story.commitsN', '{{count}} commits', { count: entry.commits.length })}
          <ul className="mt-1 flex flex-col gap-0.5">
            {entry.commits.map((commit) => (
              <li key={commit.hash} className="flex min-w-0 items-center gap-2 text-xs">
                <span className="shrink-0 font-mono text-muted-foreground">{commit.shortHash}</span>
                <span className="min-w-0 flex-1 truncate text-foreground" title={commit.subject}>
                  {commit.subject}
                </span>
                <LinesChanged added={commit.added} removed={commit.removed} />
              </li>
            ))}
          </ul>
        </>
      )
    case 'comment':
      return (
        <>
          <Who entry={entry} opens />{' '}
          {entry.handoff
            ? t('fleet.story.handoffNote', 'left a handoff note')
            : t('fleet.story.commented', 'commented')}
          <div className="mt-1 rounded-md border border-border bg-muted/40 px-2.5 py-1.5 text-sm">
            <CommentMarkdownAsync content={entry.body} />
          </div>
        </>
      )
    case 'finished':
      return (
        <>
          {t('fleet.story.finished', 'Finished by')} <Who entry={entry} />{' '}
          {t('fleet.story.withHandoff', 'with a handoff')}
          {entry.status
            ? ` · ${t('fleet.story.statusNow', 'status {{status}}', {
                status: statusLabel(entry.status, ctx.statuses)
              })}`
            : ''}
        </>
      )
    case 'goal': {
      const name = (id: string | null) =>
        (id && ctx.goals.find((goal) => goal.id === id)?.name) ?? id ?? ''
      return (
        <>
          <Who entry={entry} opens />{' '}
          {entry.to
            ? t('fleet.story.goalTo', 'moved it to the plan {{plan}}', { plan: name(entry.to) })
            : t('fleet.story.goalOut', 'took it out of {{plan}}', { plan: name(entry.from) })}
        </>
      )
    }
    case 'unlinked':
      return (
        <>
          <Who entry={entry} opens /> {t('fleet.story.chatUnlinked', 'unlinked a chat')}
        </>
      )
  }
}

export function TaskStory({
  entries,
  ctx,
  onComment
}: {
  entries: StoryEntry[]
  ctx: StoryContext
  onComment: ((body: string) => Promise<boolean>) | null
}): React.JSX.Element {
  const t = useTranslate()
  const [filter, setFilter] = useState<StoryFilter>('all')
  const shown = filter === 'all' ? entries : entries.filter((e) => storyGroup(e) === filter)
  return (
    <section aria-label={t('fleet.story.title', 'Story')} data-forca-task-story>
      <div className="mb-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
        <SectionLabel>{t('fleet.story.title', 'Story')}</SectionLabel>
        <div className="flex flex-wrap gap-0.5" role="group">
          {STORY_FILTERS.map((id) => {
            const [key, fallback] = FILTER_LABELS[id]
            return (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                onClick={() => setFilter(id)}
                className={cn(
                  'h-6 rounded-md px-2 text-xs text-muted-foreground hover:bg-accent hover:text-foreground',
                  filter === id && 'bg-accent text-foreground'
                )}
              >
                {t(key, fallback)}
              </button>
            )
          })}
        </div>
      </div>
      {shown.length === 0 ? (
        <p className="py-2 text-xs text-muted-foreground">
          {t('fleet.story.empty', 'Nothing here yet.')}
        </p>
      ) : (
        <ol className="relative flex flex-col before:absolute before:inset-y-3 before:start-[9.5px] before:w-px before:bg-border">
          {shown.map((entry) => (
            <li
              key={entry.id}
              data-forca-story-entry={entry.kind}
              title={
                entry.derived
                  ? t('fleet.story.derived', 'Rebuilt from the task’s dates and comments')
                  : undefined
              }
              className={cn(
                'grid grid-cols-[20px_minmax(0,1fr)_auto] items-start gap-x-2.5 py-1.5',
                entry.derived && 'opacity-70'
              )}
            >
              <EntryIcon entry={entry} />
              <div className="min-w-0 pt-px text-sm text-muted-foreground">
                <EntryBody entry={entry} ctx={ctx} />
              </div>
              <time
                dateTime={entry.at}
                title={new Date(entry.at).toLocaleString()}
                className="pt-0.5 text-2xs text-muted-foreground tabular-nums"
              >
                {formatWhen(entry.at)}
              </time>
            </li>
          ))}
        </ol>
      )}
      {onComment ? <CommentBox onComment={onComment} /> : null}
    </section>
  )
}
