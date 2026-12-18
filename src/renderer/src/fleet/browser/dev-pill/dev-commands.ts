// Forca fork (fleet/plans/dev-pill.md, step 4): the dev tools for the browser tab on screen, for
// ⌥D and the "Dev: …" commands in ⌘K. Each page's pill tells this module what its page offers.
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { revealTerminalPane } from '@/lib/workspace/activation/reveal-terminal-pane'
import { useAppStore } from '@/store/index'
import { readingPageInPane } from '../../reading/reading-actions'
import { stopDevServer } from '../dev-badge/dev-badge-actions'
import { usePageCheckSetting } from '../page-check/page-check-setting'
import { requestDevPanel } from './dev-panel-requests'
import { devToolFactsOf, runDevTool, type DevToolContext } from './dev-tool-actions'
import { devToolWorks, type DevCommandId } from './dev-tools-model'

const pages = new Map<string, DevToolContext>()

/** A pill says what its page offers; the returned function takes it back. */
export function publishDevToolPage(ctx: DevToolContext): () => void {
  pages.set(ctx.browserPageId, ctx)
  return () => {
    if (pages.get(ctx.browserPageId) === ctx) {
      pages.delete(ctx.browserPageId)
    }
  }
}

/** The page of the browser tab on screen, when it has a pill. */
export function activeDevToolPage(): DevToolContext | null {
  const state = useAppStore.getState()
  const worktreeId = state.activeWorktreeId
  const groupId = worktreeId ? state.activeGroupIdByWorktree[worktreeId] : undefined
  const pageId = worktreeId && groupId ? readingPageInPane(state, worktreeId, groupId) : null
  return pageId ? (pages.get(pageId) ?? null) : null
}

export function devCommandWorksOnScreen(id: DevCommandId): boolean {
  const ctx = activeDevToolPage()
  return ctx !== null && devToolWorks(id, devToolFactsOf(ctx))
}

function togglePageCheck(): void {
  const setting = usePageCheckSetting.getState()
  const on = !setting.enabled
  setting.setEnabled(on)
  toast(
    on
      ? translate('fleet.devTools.checkOn', 'Pages are checked after agent edits')
      : translate('fleet.devTools.checkOff', 'Pages are no longer checked after agent edits')
  )
}

/** Runs the command when it works on the page; does nothing otherwise. */
export function runDevCommand(id: DevCommandId, ctx: DevToolContext): void {
  if (!devToolWorks(id, devToolFactsOf(ctx))) {
    return
  }
  switch (id) {
    case 'panel':
      requestDevPanel(ctx.browserPageId)
      return
    case 'stop':
      if (ctx.port) {
        void stopDevServer(ctx.port)
      }
      return
    case 'terminal':
      if (ctx.terminal) {
        revealTerminalPane({
          worktreeId: ctx.terminal.worktreeId,
          tabId: ctx.terminal.tabId,
          leafId: null,
          executionHostId: null
        })
      }
      return
    case 'check':
      togglePageCheck()
      return
    default:
      runDevTool(id, ctx)
  }
}

/** ⌥D: the dev panel of the browser tab on screen. False when it has no local server. */
export function openDevPanelOnScreen(): boolean {
  const ctx = activeDevToolPage()
  if (!ctx?.port) {
    return false
  }
  requestDevPanel(ctx.browserPageId)
  return true
}
