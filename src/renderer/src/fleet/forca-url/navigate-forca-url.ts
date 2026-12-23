// Forca fork (FOR-423): the router. `navigateForcaUrl` sends Forca to the place a forca:// (or old
// orca://bot, forca-task:///, file:// or web) URL names, through the openers Forca already has. A URL
// only goes somewhere: it never runs, sends, deletes or changes a setting (fleet/plans/forca-urls.md,
// rule 3). A place that is gone says so in a short note and returns `gone` (rule 5).
import { parseForcaUrl } from '../../../../shared/fleet/forca-url/forca-url-parse'
import type { ForcaTarget } from '../../../../shared/fleet/forca-url/forca-url-types'
import { invalid, OPENED, type NavigateOutcome } from './forca-url-outcome'
import { openCallsPage } from '../calls/calls-page-store'
import {
  openFocusUrl,
  openMemoryUrl,
  openNewTabUrl,
  openSettingsUrl,
  openSimplePage
} from './forca-url-pages'
import { openTaskKey, openTaskRef, openTasksUrl } from './forca-url-tasks'
import { openBotUrl, openChatUrl, openTerminalUrl, openWorkspaceUrl } from './forca-url-places'
import { openFileUrl, openWebUrl } from './forca-url-files'
import { openProjectUrl } from './forca-url-project'
import { openThreadUrl } from './forca-url-thread'

export type { NavigateOutcome } from './forca-url-outcome'

export async function navigateForcaTarget(target: ForcaTarget): Promise<NavigateOutcome> {
  switch (target.kind) {
    case 'settings':
      return openSettingsUrl(target.page, target.section)
    case 'tasks':
      return openTasksUrl()
    case 'task':
      return openTaskKey(target.key)
    case 'task-ref':
      return openTaskRef(target.ref)
    case 'memory':
      return openMemoryUrl(target.project, target.tab)
    case 'focus':
      return openFocusUrl(target.tab)
    case 'page':
      return openSimplePage(target.page)
    case 'chat':
      return openChatUrl(target.sessionId, target.itemId)
    case 'call':
      openCallsPage(target.callId, target.atMs)
      return OPENED
    case 'bot':
      return openBotUrl(target.link)
    case 'workspace':
      return openWorkspaceUrl(target.workspaceId)
    case 'thread':
      return openThreadUrl(target)
    case 'project':
      return openProjectUrl(target.project)
    case 'terminal':
      return openTerminalUrl(target.terminalId)
    case 'newtab':
      return openNewTabUrl()
    case 'file':
      return openFileUrl(target.path, target.line, target.column)
    case 'web':
      return openWebUrl(target.url)
  }
}

export async function navigateForcaUrl(url: string): Promise<NavigateOutcome> {
  const target = parseForcaUrl(url)
  return target ? navigateForcaTarget(target) : invalid()
}
