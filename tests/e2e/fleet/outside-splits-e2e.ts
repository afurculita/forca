import type { Page } from '@stablyai/playwright-test'

// Forca fork only: the outside-split hook the app exposes for e2e (outside-splits.ts).

type SplitPart = { kind: 'tab'; tabId: string } | { kind: 'room'; chat: string }
type ScreenEdge = 'left' | 'right' | 'top' | 'bottom'

declare global {
  // oxlint-disable-next-line typescript-eslint/consistent-type-definitions -- declaration merging requires interface
  interface Window {
    __forcaSplits?: {
      putBeside: (worktreeId: string, tabId: string, edge?: ScreenEdge | null) => string | null
      unsplit: (worktreeId: string, id: string) => void
      showSplit: (worktreeId: string, id: string) => void
      splits: (
        worktreeId: string
      ) => readonly { id: string; direction: 'row' | 'column'; parts: SplitPart[] }[]
      onScreen: (worktreeId: string) => string | null
    }
  }
}

/** Puts a sidebar row's thing beside what the screen shows, as "Beside" does. */
export async function putBeside(page: Page, worktreeId: string, tabId: string): Promise<void> {
  await page.evaluate(
    ({ worktreeId, tabId }) => window.__forcaSplits?.putBeside(worktreeId, tabId),
    { worktreeId, tabId }
  )
}

/** The workspace's saved splits, each as its parts. */
export function savedSplits(page: Page, worktreeId: string): Promise<SplitPart[][]> {
  return page.evaluate(
    (id) => (window.__forcaSplits?.splits(id) ?? []).map((split) => split.parts),
    worktreeId
  )
}

/** The id of the split on screen, or null. */
export function splitOnScreen(page: Page, worktreeId: string): Promise<string | null> {
  return page.evaluate((id) => window.__forcaSplits?.onScreen(id) ?? null, worktreeId)
}
