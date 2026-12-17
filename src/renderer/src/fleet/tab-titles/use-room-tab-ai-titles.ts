// Forca fork: AI names for the tabs listed under a chat in the sidebar (its room tree).
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { useTabAiTitles } from './use-tab-ai-titles'
import type { TitleRow } from './tab-title-sources'

type Page = { id: string; url: string; loading?: boolean }

/** The AI name for each tab id, from the tabs and the title each row shows now. */
export function useRoomTabAiTitles(
  worktreeId: string,
  tabs: readonly Tab[],
  pages: readonly Page[] | undefined,
  titleOf: (tab: Tab) => string
): Record<string, string> {
  const rows: TitleRow[] = tabs.map((tab) => {
    const page =
      tab.contentType === 'browser'
        ? pages?.find((candidate) => candidate.id === tab.entityId)
        : undefined
    return {
      tabId: tab.id,
      label: titleOf(tab),
      url: page?.url ?? null,
      loading: page?.loading ?? false
    }
  })
  return useTabAiTitles(worktreeId, rows)
}
