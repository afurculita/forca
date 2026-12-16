// Forca fork: opening and leaving a page's reading view (📖 button, ⌥R, Esc), and the readable
// check (fleet/plans/reading-mode.md, steps 1 and 2). Everything fails quietly: a page that cannot be read
// just keeps showing itself.
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import { toReadingArticle } from './reading-article'
import { EXTRACT_SCRIPT, READERABLE_SCRIPT, scrollPageScript } from './reading-guest-scripts'
import { useReading } from './reading-store'
import { cachedReadingPlan, readingPlanKey } from './reading-plan-cache'
import { shapeReading } from './reading-plan-client'

const CHECK_TIMEOUT_MS = 3000
const EXTRACT_TIMEOUT_MS = 8000

type PaneState = Pick<
  AppState,
  'groupsByWorktree' | 'unifiedTabsByWorktree' | 'browserTabsByWorktree'
>

/** The browser page shown in a pane, or null when the pane shows something else. */
export function readingPageInPane(
  state: PaneState,
  worktreeId: string,
  groupId: string
): string | null {
  const group = state.groupsByWorktree[worktreeId]?.find((candidate) => candidate.id === groupId)
  const tab = group?.activeTabId
    ? (state.unifiedTabsByWorktree[worktreeId] ?? []).find((t) => t.id === group.activeTabId)
    : undefined
  if (tab?.contentType !== 'browser') {
    return null
  }
  const browserTab = (state.browserTabsByWorktree[worktreeId] ?? []).find(
    (candidate) => candidate.id === tab.entityId
  )
  return browserTab?.activePageId ?? null
}

/** Each pane leaving the reading view asks this for where the page should scroll to. */
const viewScrollReaders = new Map<string, () => number | null>()

export function registerReadingView(pageId: string, read: () => number | null): () => void {
  viewScrollReaders.set(pageId, read)
  return () => {
    if (viewScrollReaders.get(pageId) === read) {
      viewScrollReaders.delete(pageId)
    }
  }
}

function runInPage(pageId: string, script: string, timeoutMs: number): Promise<unknown> {
  const webview = webviewRegistry.get(pageId)
  if (!webview) {
    return Promise.resolve(null)
  }
  return Promise.race([
    Promise.resolve()
      .then((): Promise<unknown> => webview.executeJavaScript(script))
      .catch(() => null),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs))
  ])
}

/** Asks the page whether it has an article; the 📖 shows only when it does. */
export async function checkReadable(pageId: string): Promise<void> {
  const readable = (await runInPage(pageId, READERABLE_SCRIPT, CHECK_TIMEOUT_MS)) === true
  useReading.getState().setReadable(pageId, readable)
}

const opening = new Set<string>()

/** Pulls the article out of the page and shows it. False when there was nothing to show. */
export async function openReading(pageId: string): Promise<boolean> {
  if (opening.has(pageId)) {
    return false
  }
  opening.add(pageId)
  try {
    const article = toReadingArticle(await runInPage(pageId, EXTRACT_SCRIPT, EXTRACT_TIMEOUT_MS))
    if (!article) {
      return false
    }
    // A kept plan applies at once; otherwise the agent shapes the page while it is read.
    const key = readingPlanKey(article)
    const cached = cachedReadingPlan(key, article)
    useReading.getState().show(pageId, article, cached)
    if (!cached && article.blocks.length > 0) {
      void shapeReading(pageId, article, key)
    }
    return true
  } finally {
    opening.delete(pageId)
  }
}

/** Leaves the reading view; the page scrolls to the block that was at the top of the view. */
export function closeReading(pageId: string, scrollPage = true): void {
  const y = scrollPage ? viewScrollReaders.get(pageId)?.() : null
  useReading.getState().hide(pageId)
  if (typeof y === 'number') {
    void runInPage(pageId, scrollPageScript(y), CHECK_TIMEOUT_MS)
  }
}

/** The 📖 button of a page. */
export function toggleReadingFor(pageId: string): void {
  if (useReading.getState().open[pageId]) {
    closeReading(pageId)
    return
  }
  void openReading(pageId)
}

/** ⌥R: the reading view of the page in the focused pane. False when that pane shows no page. */
export function toggleReadingMode(): boolean {
  const state = useAppStore.getState()
  const worktreeId = state.activeWorktreeId
  const groupId = worktreeId ? state.activeGroupIdByWorktree[worktreeId] : undefined
  const pageId = worktreeId && groupId ? readingPageInPane(state, worktreeId, groupId) : null
  if (!pageId) {
    return false
  }
  const reading = useReading.getState()
  if (!reading.open[pageId] && !reading.readable[pageId]) {
    return false
  }
  toggleReadingFor(pageId)
  return true
}

/** A link in the reading view: the page leaves reading mode and goes there. */
export function followReadingLink(pageId: string, href: string): void {
  closeReading(pageId, false)
  void webviewRegistry
    .get(pageId)
    ?.loadURL(href)
    .catch(() => undefined)
}
