import { BrowserError } from '../../browser-error'
import type { BrowserManager } from '../../guest-lifecycle/manager/browser-manager'
import { assertRemoteCliPageAccess } from '../../routing/input-ownership/remote-cli-page-admission'
import { isPageTextWithheld } from '../agent-browser-withheld-page-text'
import type { AgentBrowserHelperCommands } from '../helper-process/agent-browser-helper-commands'
import type { ActionEffectsHost } from '../observation/agent-browser-action-effects'
import type { AgentBrowserSessions } from '../session-lifecycle/agent-browser-sessions'
import type { ResolvedBrowserCommandTarget } from '../session-routing/agent-browser-command-target'
import type { AgentPageTargets } from '../session-routing/agent-page-targets'
import type { RegisteredBrowserPages } from '../session-routing/registered-browser-pages'
import { isPageReadLaneClear, runPageRead } from './agent-browser-page-read-lane'
import { prefetchAxTree } from '../../cdp/debugger/cdp-ax-tree-read'

const EFFECTS_SNAPSHOT_TIMEOUT_MS = 5_000

type AgentPageActionEffectsHost = {
  browserManager: Pick<
    BrowserManager,
    | 'getBrowserPageLoadError'
    | 'getWorktreeIdForTab'
    | 'observePageEvents'
    | 'paintHolds'
    | 'rowState'
  >
  pages: Pick<
    RegisteredBrowserPages,
    'getRegisteredTabs' | 'getWebContents' | 'resolveAuthNoticeProfile'
  >
  targets: Pick<AgentPageTargets, 'resolveCommandTarget'>
  sessions: Pick<AgentBrowserSessions, 'ensure' | 'get'>
  exec: AgentBrowserHelperCommands['exec']
}

/** Reads what an agent's action changed on its page, for the report added to the action's result. */
export class AgentPageActionEffects {
  constructor(private readonly host: AgentPageActionEffectsHost) {}

  hostFor(
    worktreeId: string | undefined,
    browserPageId: string,
    sessionName: string,
    webContentsId: number
  ): ActionEffectsHost {
    const { browserManager, pages, sessions, targets } = this.host
    const currentTarget = (): ResolvedBrowserCommandTarget =>
      targets.resolveCommandTarget(worktreeId, browserPageId)
    const workspaceTabs = (): Map<string, number> =>
      pages.getRegisteredTabs(browserManager.getWorktreeIdForTab(browserPageId))
    const withholdsPageText = async (): Promise<boolean> => {
      try {
        const url = pages.getWebContents(currentTarget().webContentsId)?.getURL() ?? ''
        return await isPageTextWithheld({ browserPageId, url })
      } catch {
        return false
      }
    }
    return {
      guest: () => {
        try {
          return pages.getWebContents(currentTarget().webContentsId)
        } catch {
          return null
        }
      },
      tabUrls: () =>
        new Map(
          [...workspaceTabs()].map(([tabId, webContentsId]) => {
            const wc = pages.getWebContents(webContentsId)
            try {
              assertRemoteCliPageAccess(webContentsId)
            } catch {
              return [tabId, null]
            }
            return [tabId, wc?.getURL() ?? null]
          })
        ),
      withholdsPageText,
      loadError: () => {
        const error = browserManager.getBrowserPageLoadError(browserPageId)
        return error ? `${error.description} (${error.code})` : null
      },
      httpStatus: () => browserManager.rowState.getBrowserPageHttpStatus(browserPageId),
      authNoticeProfile: () => pages.resolveAuthNoticeProfile(browserPageId),
      hasDeltaBaseline: () => sessions.get(sessionName)?.hasDeltaBaseline === true,
      forgetDeltaBaseline: () => sessions.get(sessionName)?.forgetDeltaBaseline(),
      snapshotDelta: () =>
        runPageRead(browserPageId, async () => {
          // Helper-free fast paths start the session here; a process swap reattaches it.
          await sessions.ensure(sessionName, browserPageId, currentTarget().webContentsId)
          // The reply names no page, so one withheld as the read starts must not return its text.
          const withheld = await withholdsPageText()
          const reply = await this.host.exec(sessionName, ['snapshot', '--delta'], {
            // A wedged page must not hold a finished action for agent-browser's 30 s.
            timeoutMs: EFFECTS_SNAPSHOT_TIMEOUT_MS,
            // This optional read can run before the action's URL check.
            interceptStep: 'snapshot',
            timeoutError: new BrowserError('browser_timeout', 'Timed out reading the page')
          })
          sessions.get(sessionName)?.noteDeltaBaseline()
          if (withheld) {
            throw new BrowserError('browser_error', 'This page withholds its text')
          }
          return reply
        }),
      // Forca fork: only a live helper session reads through the proxy, and a read-ahead keeps
      // to the lane's rule that page reads do not stack.
      prefetchRead: () => {
        const session = sessions.get(sessionName)
        const guest = session?.initialized ? pages.getWebContents(session.webContentsId) : null
        return guest && isPageReadLaneClear(browserPageId) ? prefetchAxTree(guest) : undefined
      },
      // Forca fork: keeps a hidden page drawing while an action runs (agent-browser-request-watch.ts).
      holdPaint: () => browserManager.paintHolds.holdPaintForCapture(webContentsId),
      observePageEvents: (listener) => browserManager.observePageEvents(browserPageId, listener),
      admit: (webContentsId) => assertRemoteCliPageAccess(webContentsId)
    }
  }
}
