// Forca fork: one ✦ Ask answer. When the tab shows a reading view, the answer's section marks
// become links that scroll the view to the section (fleet/plans/wikipedia.md, step 4).
import { useMemo } from 'react'
import { CommentMarkdownAsync } from '@/components/comment-markdown/comment-markdown-lazy'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { readingSectionMarks } from '../reading/reading-context-text'
import { jumpInReading } from '../reading/reading-jump'
import { useReading } from '../reading/reading-store'
import { linkSectionMarks, sectionFromHref } from './tab-chat-section-links'

export function TabChatAnswerText({ tab, text }: { tab: Tab; text: string }): React.JSX.Element {
  const pageId = useAppStoreKey(
    'browserTabsByWorktree',
    (byWorktree) =>
      byWorktree[tab.worktreeId]?.find((entry) => entry.id === tab.entityId)?.activePageId ?? null
  )
  const article = useReading((state) => (pageId ? state.open[pageId] : undefined))
  const sections = useMemo(() => (article ? readingSectionMarks(article) : []), [article])
  const content = useMemo(
    () =>
      linkSectionMarks(
        text,
        sections.map((section) => section.text)
      ),
    [text, sections]
  )
  return (
    <CommentMarkdownAsync
      content={content}
      onLinkClick={(event, href) => {
        const at = sectionFromHref(href)
        if (at === null) {
          return
        }
        event.preventDefault()
        const section = sections[at - 1]
        if (pageId && section) {
          jumpInReading(pageId, section.id)
        }
      }}
    />
  )
}
