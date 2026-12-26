// Forca fork: the Now view's sections, drawn from a NowModel: the count strip, Needs you, Working
// now, In review and Up next (fleet/plans/tasks-redesign.md, "Now"; mockup screen 1).
import { useState } from 'react'
import type React from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { useTasksTabWidth } from '../../use-tasks-tab-width'
import type { NowModel } from './now-model'
import { NeedsYou } from './NowNeeds'
import { ReviewRowView, UpNextRowView, WorkingCardView } from './NowRows'
import { SectionHead, type NowActions } from './now-parts'

export type { NowActions } from './now-parts'

const REVIEW_SHOWN = 3

function CountStrip({ counts }: { counts: NowModel['counts'] }): React.JSX.Element {
  const t = useTranslate()
  const parts: [number, string, boolean][] = [
    [counts.needYou, t('fleet.now.count.needYou', 'need you'), counts.needYou > 0],
    [counts.working, t('fleet.now.count.working', 'working'), false],
    [counts.inReview, t('fleet.now.count.inReview', 'in review'), false],
    [counts.todo, t('fleet.now.count.todo', 'to do'), false],
    [counts.backlog, t('fleet.now.count.backlog', 'backlog'), false],
    [counts.doneThisWeek, t('fleet.now.count.doneThisWeek', 'done this week'), false]
  ]
  return (
    <div
      data-forca-now-counts
      className="flex flex-wrap gap-x-3.5 gap-y-1 border-b border-border px-4 py-1.5 text-xs text-muted-foreground"
    >
      {parts.map(([count, label, warn]) => (
        <span key={label}>
          <b
            className={cn(
              'font-semibold tabular-nums text-foreground',
              warn && 'text-status-warning-text'
            )}
          >
            {count}
          </b>{' '}
          {label}
        </span>
      ))}
    </div>
  )
}

export function NowBody({
  model,
  actions,
  worktreeId,
  loading = false,
  now
}: {
  model: NowModel
  actions: NowActions
  /** The workspace whose Tasks tab this is, for the cards' live peek; null hides it. */
  worktreeId: string | null
  loading?: boolean
  now?: number
}): React.JSX.Element {
  const t = useTranslate()
  const { narrow } = useTasksTabWidth()
  const [allReview, setAllReview] = useState(false)
  const [openedAt] = useState(() => Date.now())
  const review = allReview ? model.inReview : model.inReview.slice(0, REVIEW_SHOWN)
  return (
    <div data-forca-now className="flex min-w-0 flex-col">
      <CountStrip counts={model.counts} />
      <div className="flex min-w-0 flex-col px-4 pt-3.5 pb-5">
        {loading ? (
          <div className="flex items-center gap-2 px-2 py-1.5 text-xs text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            {t('fleet.now.loading', 'Loading tasks')}
          </div>
        ) : null}
        <NeedsYou needs={model.needs} actions={actions} />

        <SectionHead title={t('fleet.now.working', 'Working now')} count={model.working.length} />
        {model.working.length ? (
          <div className={cn('grid gap-2', narrow ? 'grid-cols-1' : 'grid-cols-2')}>
            {model.working.map((card) => (
              <WorkingCardView
                key={card.chat.sessionId}
                card={card}
                actions={actions}
                now={now ?? openedAt}
                worktreeId={worktreeId}
              />
            ))}
          </div>
        ) : (
          <p className="px-2 py-1.5 text-xs text-muted-foreground">
            {t('fleet.now.nothingWorking', 'No chat works on a task right now.')}
          </p>
        )}

        {model.inReview.length ? (
          <>
            <SectionHead
              title={t('fleet.now.inReview', 'In review')}
              count={model.inReview.length}
              right={t('fleet.now.inReviewNote', 'built, waiting for your look')}
            />
            {review.map((row) => (
              <ReviewRowView key={row.task.ref.id} row={row} actions={actions} />
            ))}
            {model.inReview.length > REVIEW_SHOWN ? (
              <button
                type="button"
                className="self-start rounded-md px-2 py-1 text-xs text-muted-foreground hover:text-foreground"
                onClick={() => setAllReview(!allReview)}
              >
                {allReview
                  ? t('fleet.now.showFewer', 'Show fewer')
                  : t('fleet.now.showMore', 'Show {{count}} more', {
                      count: model.inReview.length - REVIEW_SHOWN
                    })}
              </button>
            ) : null}
          </>
        ) : null}

        {model.upNext.length ? (
          <>
            <SectionHead
              title={t('fleet.now.upNext', 'Up next')}
              count={t('fleet.now.onePerPlan', 'one per active plan')}
            />
            {model.upNext.map((row) => (
              <UpNextRowView key={row.task.ref.id} row={row} actions={actions} />
            ))}
          </>
        ) : null}
      </div>
    </div>
  )
}
