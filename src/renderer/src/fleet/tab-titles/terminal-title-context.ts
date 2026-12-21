// Forca fork: what a terminal tab shows, for its AI name. A terminal on screen is read from its
// pane; one that is not (most of them) from the app's own copy of its output.
import { useAppStore } from '@/store/index'
import { readTerminalContextText } from '@/lib/agent-session/context/terminal-context-text'
import { terminalTail } from '../../../../shared/fleet/tab-titles/tab-titles-prompt'
import { getTabChatTerminal } from '../tab-chat/tab-chat-terminal-registry'
import { snapshotText } from './tab-title-sources'

const SNAPSHOT_ROWS = 60

/**
 * The terminal's folder, starting at the project folder's own name ("listio/apps/web"). A bare "."
 * for the project root would hide the project name, which is often the best part of the tab name.
 */
export function relativeFolder(cwd: string, workspacePath: string): string {
  const parts = (path: string): string[] => path.split('/').filter(Boolean)
  const project = parts(workspacePath).at(-1)
  if (project && (cwd === workspacePath || cwd.startsWith(`${workspacePath}/`))) {
    return [project, ...parts(cwd.slice(workspacePath.length))].join('/')
  }
  return parts(cwd).slice(-2).join('/')
}

/** A terminal's last lines and folder. Both are empty when the terminal cannot be read. */
export async function terminalTitleContext(
  tabId: string,
  entityId: string,
  workspacePath: string
): Promise<{ text: string; where: string }> {
  const terminal = getTabChatTerminal(entityId) ?? getTabChatTerminal(tabId)
  let text = terminal ? terminalTail(readTerminalContextText(terminal)) : ''
  const ptys = useAppStore.getState().ptyIdsByTabId
  const ptyId = ptys[entityId]?.[0] ?? ptys[tabId]?.[0]
  if (!ptyId) {
    return { text, where: '' }
  }
  const snapshot = await window.api.pty
    .getMainBufferSnapshot(ptyId, { scrollbackRows: SNAPSHOT_ROWS })
    .catch(() => null)
  if (!text && snapshot?.data) {
    text = terminalTail(snapshotText(snapshot.data))
  }
  const cwd = snapshot?.cwd || (await window.api.pty.getCwd(ptyId).catch(() => ''))
  return { text, where: cwd ? relativeFolder(cwd, workspacePath) : '' }
}
