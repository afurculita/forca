// Forca fork: a ✦ Ask answer (fleet/plans/youtube.md, step 3). On a tab showing a video, its
// [m:ss] times are drawn as small time links that jump the video; elsewhere it is plain Markdown.
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { CommentMarkdownAsync } from '@/components/comment-markdown/comment-markdown-lazy'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { seekVideo } from './video-actions'
import { linkVideoTimes, videoTimeFromHref } from './video-answer-times'
import { useVideo } from './video-store'
import './video-panel.css'

/** The page a browser tab shows, when it shows a video. */
function useVideoPageOf(tab: Tab): string | null {
  const pageId = useAppStoreFields(['browserTabsByWorktree'], (state) =>
    tab.contentType === 'browser'
      ? ((state.browserTabsByWorktree[tab.worktreeId] ?? []).find(
          (candidate) => candidate.id === tab.entityId
        )?.activePageId ?? '')
      : ''
  )
  const isVideo = useVideo((s) =>
    pageId ? s.video[pageId] === true || s.open[pageId] !== undefined : false
  )
  return pageId && isVideo ? pageId : null
}

export function VideoAwareAnswer({ tab, text }: { tab: Tab; text: string }): React.JSX.Element {
  const pageId = useVideoPageOf(tab)
  if (!pageId) {
    return <CommentMarkdownAsync content={text} />
  }
  return (
    <div
      data-video-answer=""
      onClickCapture={(event) => {
        const link = (event.target as HTMLElement).closest('a')
        const seconds = videoTimeFromHref(link?.getAttribute('href'))
        if (seconds !== null) {
          event.preventDefault()
          event.stopPropagation()
          seekVideo(pageId, seconds)
        }
      }}
    >
      <CommentMarkdownAsync content={linkVideoTimes(text)} />
    </div>
  )
}
