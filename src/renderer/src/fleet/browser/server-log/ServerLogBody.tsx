import { useEffect, useLayoutEffect, useRef } from 'react'
import { cn } from '@/lib/class-names'
import { linesAroundMoment, type ServerLogLine } from './server-log-lines'

// Forca fork (LOCAL-264): the server log's text. It follows new output while scrolled to the
// bottom, and marks the lines printed around a failed request the user picked.

// Within this many pixels of the bottom counts as "at the bottom", so new output scrolls in.
const FOLLOW_SLACK_PX = 24

export function ServerLogBody({
  lines,
  since,
  jumpTo,
  emptyText
}: {
  lines: readonly ServerLogLine[]
  since: number | null
  /** The failed request's moment to show, with a counter so picking it again scrolls again. */
  jumpTo: { at: number; seq: number } | null
  emptyText: string
}): React.JSX.Element {
  const scrollerRef = useRef<HTMLDivElement | null>(null)
  const followRef = useRef(true)
  const moment = jumpTo && since !== null ? linesAroundMoment(lines, jumpTo.at, since) : null
  const marked = moment?.kind === 'lines' ? moment : null

  // Follow new output only while the reader is at the bottom.
  useLayoutEffect(() => {
    const scroller = scrollerRef.current
    if (scroller && followRef.current) {
      scroller.scrollTop = scroller.scrollHeight
    }
  }, [lines])

  const firstMarked = marked ? marked.first : null
  const jumpSeq = jumpTo?.seq ?? null
  // Only a new pick scrolls; new output must not pull the reader back to the mark.
  const scrolledForRef = useRef<number | null>(null)
  useEffect(() => {
    if (firstMarked === null || jumpSeq === null || scrolledForRef.current === jumpSeq) {
      return
    }
    const row = scrollerRef.current?.querySelector(`[data-line="${firstMarked}"]`)
    if (row instanceof HTMLElement) {
      scrolledForRef.current = jumpSeq
      followRef.current = false
      row.scrollIntoView({ block: 'center' })
    }
  }, [firstMarked, jumpSeq])

  return (
    <div
      ref={scrollerRef}
      role="log"
      data-forca-server-log-lines=""
      className="scrollbar-sleek min-h-0 flex-1 overflow-auto py-1 font-mono text-[11px] leading-[1.45] text-foreground select-text"
      onScroll={(event) => {
        const el = event.currentTarget
        followRef.current = el.scrollHeight - el.scrollTop - el.clientHeight <= FOLLOW_SLACK_PX
      }}
    >
      {lines.length === 0 ? (
        <div className="px-3 py-2 font-sans text-xs text-muted-foreground">{emptyText}</div>
      ) : (
        lines.map((line, index) => {
          const isMarked = marked !== null && index >= marked.first && index <= marked.last
          return (
            <div
              // Lines have no id of their own; the list only grows at the end or starts over.
              key={index}
              data-line={index}
              data-marked={isMarked ? '' : undefined}
              className={cn(
                'px-3 break-all whitespace-pre-wrap',
                isMarked && 'bg-status-warning-background text-status-warning-text'
              )}
            >
              {line.text || ' '}
            </div>
          )
        })
      )}
    </div>
  )
}
