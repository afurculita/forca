// Forca fork: small parts of the video transcript tab (fleet/plans/youtube.md, "Transcript as an
// article"): the chips that narrow it to key moments or notes, the Follow switch, and the list
// those chips show.
import { useEffect, useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { seekVideo } from './video-actions'
import { useVideoLayout } from './video-layout'
import { VideoTime } from './VideoTime'

export type TranscriptFilter = 'all' | 'key' | 'notes'

/** Height of an element, kept up to date. */
export function useHeight(node: HTMLElement | null): number {
  const [height, setHeight] = useState(0)
  useEffect(() => {
    if (!node) {
      return
    }
    const measure = (): void => setHeight(node.clientHeight)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [node])
  return height
}

/** The key points or notes alone, in time order (the chips). */
export function MarkedList({
  pageId,
  items
}: {
  pageId: string
  items: { t: number; label: string; said: string | null; kind: 'key' | 'note' }[]
}): React.JSX.Element {
  return (
    <div data-video-marked-list="" className="text-[13px] leading-snug">
      {items.map((item, index) => (
        <div
          key={index}
          data-video-marked={item.kind}
          onClick={() => seekVideo(pageId, item.t)}
          className="-mx-1.5 flex cursor-pointer items-baseline rounded-md px-1.5 py-1.5 hover:bg-muted"
        >
          <VideoTime pageId={pageId} seconds={item.t} />
          <div className="min-w-0 flex-1">
            <div
              className={
                item.kind === 'key'
                  ? 'font-medium'
                  : 'border-l-2 border-sky-500/70 pl-2 font-medium'
              }
            >
              {item.label}
            </div>
            {item.said ? (
              <div className="mt-0.5 text-[12.5px] text-muted-foreground">{item.said}</div>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  )
}

/** All · Key moments · My notes, and the Follow switch. */
export function TranscriptFilters({
  filter,
  keyCount,
  noteCount,
  onFilter
}: {
  filter: TranscriptFilter
  keyCount: number
  noteCount: number
  onFilter: (filter: TranscriptFilter) => void
}): React.JSX.Element {
  const t = useTranslate()
  const follow = useVideoLayout((s) => s.follow)
  const setFollow = useVideoLayout((s) => s.setFollow)
  const chip = (value: TranscriptFilter, label: string, count?: number): React.JSX.Element => (
    <button
      type="button"
      data-video-filter={value}
      aria-pressed={filter === value}
      onClick={() => onFilter(value)}
      className={`rounded-full px-2 py-0.5 text-[11.5px] ${
        filter === value
          ? 'bg-foreground text-background'
          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
      }`}
    >
      {label}
      {count !== undefined ? <span className="ml-1 tabular-nums opacity-70">{count}</span> : null}
    </button>
  )
  return (
    <div className="mt-1.5 flex items-center gap-0.5">
      {chip('all', t('fleet.video.filterAll', 'All'))}
      {keyCount > 0 ? chip('key', t('fleet.video.filterKey', 'Key moments'), keyCount) : null}
      {noteCount > 0 ? chip('notes', t('fleet.video.filterNotes', 'My notes'), noteCount) : null}
      <button
        type="button"
        data-video-follow-toggle=""
        aria-pressed={follow}
        title={t('fleet.video.followTitle', 'Show the sentence being said big')}
        onClick={() => {
          setFollow(!follow)
          onFilter('all')
        }}
        className="ml-auto inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 text-[11.5px] text-muted-foreground hover:text-foreground"
      >
        <span
          aria-hidden
          className={`relative h-3 w-5 rounded-full transition-colors ${
            follow ? 'bg-primary' : 'bg-muted-foreground/35'
          }`}
        >
          <span
            className={`absolute top-0.5 size-2 rounded-full bg-background transition-[left] ${
              follow ? 'left-[10px]' : 'left-0.5'
            }`}
          />
        </span>
        {t('fleet.video.follow', 'Follow')}
      </button>
    </div>
  )
}
