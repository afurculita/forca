// Forca fork (FOR-425): the forca:// link (or file:// / web address) of a tab, for "Copy Link"
// (fleet/plans/forca-urls.md). Null when a tab has no place a link can bring back.
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { formatForcaUrl } from '../../../../../shared/fleet/forca-url/forca-url-format'
import { parseForcaUrl } from '../../../../../shared/fleet/forca-url/forca-url-parse'
import type { ForcaTarget } from '../../../../../shared/fleet/forca-url/forca-url-types'
import type { Tab } from '../../../../../shared/workspace-layout/tab-groups/tab-types'
import type { TabReference } from '@/components/tab-bar/pane-actions/tab-reference'

const CHAT_TAB_PREFIX = 'structured-agent-session-'

/** The URL of a place, only when it reads back to a place (a bad id makes no link). */
function linkOf(target: ForcaTarget): string | null {
  const url = formatForcaUrl(target)
  return parseForcaUrl(url) ? url : null
}

function fileLink(path: string | null | undefined): string | null {
  return path && path.startsWith('/')
    ? linkOf({ kind: 'file', path, line: null, column: null })
    : null
}

/** For tab strip and sidebar menus that already build a Copy Tab ID reference. */
export function linkForTabReference(reference: TabReference): string | null {
  switch (reference.kind) {
    case 'chat': {
      const sessionId =
        reference.orcaSessionId ??
        (reference.unifiedTabId.startsWith(CHAT_TAB_PREFIX)
          ? reference.unifiedTabId.slice(CHAT_TAB_PREFIX.length)
          : null)
      return sessionId ? linkOf({ kind: 'chat', sessionId, itemId: null }) : null
    }
    case 'terminal':
      return linkOf({
        kind: 'terminal',
        terminalId: reference.terminalTabId ?? reference.unifiedTabId
      })
    case 'editor':
      return fileLink(reference.filePath)
    case 'browser':
      // Why: a page's link is its own address; those menus copy it with their own item.
      return null
  }
}

/** For fork menus that hold the tab itself (sidebar rows, pane heads). */
export function linkForTab(
  tab: Pick<Tab, 'contentType' | 'entityId'>,
  filePath: string | null = null
): string | null {
  switch (tab.contentType) {
    case 'agent-session':
      return linkOf({ kind: 'chat', sessionId: tab.entityId, itemId: null })
    case 'terminal':
      return linkOf({ kind: 'terminal', terminalId: tab.entityId })
    case 'editor':
    case 'diff':
      return fileLink(filePath)
    // A page's link is its address; the rest have no place a link can bring back yet.
    case 'browser':
    case 'room':
    case 'simulator':
    case 'conflict-review':
    case 'check-details':
    case 'git-graph':
    case 'pull-request':
      return null
  }
}

/** A chat's `forca://chat/<session-id>`; it opens the chat also when closed. */
export function chatLink(sessionId: string): string | null {
  return linkOf({ kind: 'chat', sessionId, itemId: null })
}

export function workspaceLink(workspaceId: string): string | null {
  return linkOf({ kind: 'workspace', workspaceId })
}

export async function copyForcaLink(url: string): Promise<void> {
  try {
    await window.api.ui.writeClipboardText(url)
    toast.success(translate('fleet.forcaUrl.linkCopied', 'Link copied'))
  } catch {
    toast.error(translate('fleet.forcaUrl.linkCopyFailed', 'Could not copy the link'))
  }
}
