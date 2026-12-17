// Forca fork: what the model is told about each sidebar tab, and the key its AI name is kept under.
import { stripAnsiEscapeSequences } from '../../../../shared/terminal/protocol/escape/ansi-escape-sequences'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import {
  pageAddress,
  type TabTitleSource
} from '../../../../shared/fleet/tab-titles/tab-titles-prompt'

/** A sidebar row, as the Tabs list builds it. */
export type TitleRow = {
  tabId: string
  label: string
  url: string | null
  loading: boolean
}

// A terminal title that says nothing about the work: a default name or a bare shell.
const PLAIN_TERMINAL_TITLE = /^(terminal( \d+)?|-?(zsh|bash|fish|sh|nu|pwsh|powershell)|shell)$/i

// An unread count some sites put before the title: "(9) Inbox", "(99+) Feed".
const UNREAD_COUNT = /^\(\d+\+?\)\s+/

/** A page title without its unread count, which changes often and says nothing about the page. */
export function pageTitleText(title: string): string {
  return title.replace(UNREAD_COUNT, '')
}

/**
 * The address part of a page's key: host, path and query, no fragment. The query matters: on
 * YouTube every video is /watch, told apart only by ?v=, and the title catches up after the
 * address, so a key without the query would give the new video the old one's name.
 */
function pageKeyAddress(url: string): string {
  try {
    const parsed = new URL(url)
    return `${parsed.host}${parsed.pathname.replace(/\/$/, '')}${parsed.search}`
  } catch {
    return url
  }
}

/** The terminal title part of a terminal's key: its command, or nothing for an idle shell. */
export function terminalCommandTitle(title: string): string {
  const trimmed = title.trim()
  return PLAIN_TERMINAL_TITLE.test(trimmed) ? '' : trimmed
}

/**
 * The tab to name and its key, or null for a tab that keeps its own name: one the person renamed,
 * a chat, a page still loading or blank. The key changes when the tab shows something new: a page
 * by its address (with its query) and title (without an unread count), a file by its path, a terminal by the command it runs, any other view
 * by its title.
 */
export function tabTitleSource(
  tab: Pick<Tab, 'id' | 'entityId' | 'contentType'> &
    Partial<Pick<Tab, 'viewMode' | 'customLabel'>>,
  row: TitleRow,
  workspacePath: string
): { key: string; source: Omit<TabTitleSource, 'text'> } | null {
  if (tab.customLabel?.trim()) {
    return null
  }
  const title = row.label.trim()
  switch (tab.contentType) {
    case 'browser': {
      const url = row.url ?? ''
      if (row.loading || !url || url.startsWith('about:')) {
        return null
      }
      const where = pageAddress(url)
      const text = pageTitleText(title)
      return {
        key: `page|${pageKeyAddress(url)}|${text}`,
        source: { id: tab.id, kind: 'page', title: text, where }
      }
    }
    case 'editor':
    case 'diff':
    case 'conflict-review': {
      const path = tab.entityId
      const where =
        workspacePath && path.startsWith(`${workspacePath}/`)
          ? path.slice(workspacePath.length + 1)
          : path
      return {
        key: `file|${tab.contentType}|${path}`,
        source: { id: tab.id, kind: 'file', title, where }
      }
    }
    case 'terminal':
      return tab.viewMode === 'chat'
        ? null
        : {
            key: `terminal|${tab.id}|${terminalCommandTitle(title)}`,
            source: { id: tab.id, kind: 'terminal', title }
          }
    case 'pull-request':
    case 'check-details':
    case 'git-graph':
    case 'simulator':
      return title
        ? { key: `view|${tab.contentType}|${title}`, source: { id: tab.id, kind: 'view', title } }
        : null
    default:
      // Chats and rooms have their own names.
      return null
  }
}

/** Plain text from a terminal output stream: no escapes, no carriage-return redraws. */
export function snapshotText(data: string): string {
  return stripAnsiEscapeSequences(data)
    .split('\n')
    .map((line) => {
      // A carriage return redraws the line: only the last drawing shows.
      const parts = line.replace(/\r$/, '').split('\r')
      return parts.at(-1) ?? ''
    })
    .join('\n')
}
