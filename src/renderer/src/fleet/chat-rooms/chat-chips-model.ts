import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'

type BrowserTitles = readonly { id: string; title: string; url: string }[]

/** The title a tab shows in its strip, with a page's own title for a browser tab. */
export function liveTabTitle(tab: Tab, browserTabs: BrowserTitles | undefined): string {
  const label = tab.customLabel ?? tab.generatedLabel ?? tab.label
  if (tab.contentType !== 'browser') {
    return label
  }
  const page = browserTabs?.find((candidate) => candidate.id === tab.entityId)
  return page?.title || page?.url || label
}
