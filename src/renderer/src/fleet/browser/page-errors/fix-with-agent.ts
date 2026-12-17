import { workspacePortScanKeyForTarget } from '@/lib/workspace-ports/workspace-port-scan-requests'
import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store/index'
import type { BrowserWorkspace } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import {
  fixWithAgentPrompt,
  type FixWithAgentInput
} from '../../../../../shared/fleet/fix-with-agent-prompt'
import { localPageAddress } from '../../../../../shared/fleet/local-pages'
import { sendToTabRoomAgent } from '../../tab-chat/hand-to-agent'
import { findDevServerPort, serverKindLabel } from '../dev-badge/dev-badge-model'
import { snapshotLines } from '../server-log/server-log-lines'

// Forca fork (LOCAL-265): "Fix with agent" on a local page with errors. It gathers the page's
// errors, failed requests, a screenshot and the server's last output, and sends them to the
// room's agent the way "Hand to agent" does (tab-chat/hand-to-agent.ts): to the chat that owns
// the tab, or a new room agent for it.

const LOCAL_SCAN_KEY = workspacePortScanKeyForTarget({ kind: 'local' })
const SERVER_ROWS = 200

/** The server terminal's last lines, found the way the dev badge finds it (LOCAL-255). */
async function readServer(url: string): Promise<FixWithAgentInput['server']> {
  const api = window.api.fleet?.devServer
  const ports = useAppStore.getState().workspacePortScansByKey[LOCAL_SCAN_KEY]?.ports
  const address = localPageAddress(url)
  if (!api || !address) {
    return null
  }
  const isThisMac = address.kind === 'local-name' ? await api.hostIsThisMac(address.host) : false
  const port = findDevServerPort(url, ports, isThisMac)
  if (!port?.pid) {
    return null
  }
  const info = await api.info(port.pid).catch(() => null)
  if (!info?.ptyId) {
    return null
  }
  const label = `${serverKindLabel(info.commandLine, port.processName)} on port ${port.port}`
  const snapshot = await window.api.pty
    .getMainBufferSnapshot(info.ptyId, { scrollbackRows: SERVER_ROWS })
    .catch(() => null)
  return snapshot ? { label, lines: snapshotLines(snapshot.data) } : null
}

/** Throws with a plain message when nothing could be sent. */
export async function fixPageWithAgent(
  workspace: Pick<BrowserWorkspace, 'id' | 'worktreeId'>,
  browserPageId: string,
  /** The dev server's build error, when its live-reload socket reported one (LOCAL-263). */
  buildError: string | null = null
): Promise<void> {
  const tab = (useAppStore.getState().unifiedTabsByWorktree[workspace.worktreeId] ?? []).find(
    (candidate) => candidate.contentType === 'browser' && candidate.entityId === workspace.id
  )
  const report = await window.api.fleet?.pageErrors.report(browserPageId)
  if (!tab || !report) {
    throw new Error(translate('fleet.pageErrors.pageGone', 'This page is gone.'))
  }
  const server = await readServer(report.url)
  await sendToTabRoomAgent(
    tab,
    fixWithAgentPrompt({ pageId: browserPageId, ...report, server, buildError })
  )
}
