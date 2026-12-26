// Forca fork (FOR-428, FOR-430): a browser tab whose address is a forca:// page shows that Forca
// page over its blank webview, like the New Browser Tab page (fleet/plans/forca-urls.md, "Pages as
// tabs"). The tab gets the address bar, a sidebar row and a place in rooms and splits for free.
import { translate } from '@/i18n/i18n'
import { isBlankBrowserUrl } from '../../../../../shared/browser/browser-blank-page'
import { FORCA_NEWTAB_URL } from '../../../../../shared/fleet/forca-url/forca-newtab'
import {
  isForcaSchemeUrl,
  parseForcaUrl
} from '../../../../../shared/fleet/forca-url/forca-url-parse'
import type {
  ForcaFocusTab,
  ForcaMemoryTab,
  ForcaSimplePage
} from '../../../../../shared/fleet/forca-url/forca-url-types'

/**
 * The simple pages that open as tabs. Activity stays full window: its live terminal previews only
 * attach while it is the window's view. Artifacts and Mobile are not in the plan's list.
 */
export const FORCA_TAB_SIMPLE_PAGES = ['links', 'skills', 'automations', 'plugins'] as const
export type ForcaTabSimplePage = (typeof FORCA_TAB_SIMPLE_PAGES)[number]

export function isForcaTabSimplePage(page: ForcaSimplePage): page is ForcaTabSimplePage {
  return FORCA_TAB_SIMPLE_PAGES.some((candidate) => candidate === page)
}

/** A Forca page a browser tab can show. */
export type ForcaTabPage =
  | { kind: 'settings'; page: string | null; section: string | null }
  | { kind: 'tasks'; key: string | null }
  | { kind: 'memory'; project: string | null; tab: ForcaMemoryTab }
  | { kind: 'focus'; tab: ForcaFocusTab }
  | { kind: 'page'; page: ForcaTabSimplePage }

/** The Forca page a browser tab's address names, or null for web pages and other places. */
export function forcaTabPageOf(url: string): ForcaTabPage | null {
  if (!isForcaSchemeUrl(url)) {
    return null
  }
  const target = parseForcaUrl(url)
  if (!target) {
    return null
  }
  switch (target.kind) {
    case 'settings':
      return { kind: 'settings', page: target.page, section: target.section }
    case 'tasks':
      return { kind: 'tasks', key: null }
    case 'task':
      return { kind: 'tasks', key: target.key }
    case 'memory':
      return { kind: 'memory', project: target.project, tab: target.tab }
    case 'focus':
      return { kind: 'focus', tab: target.tab ?? 'now' }
    case 'page':
      return isForcaTabSimplePage(target.page) ? { kind: 'page', page: target.page } : null
    case 'task-ref':
    case 'call':
    case 'chat':
    case 'bot':
    case 'workspace':
    case 'project':
    case 'thread':
    case 'terminal':
    case 'newtab':
    case 'file':
    case 'web':
      return null
  }
}

/** Which page a tab shows, ignoring where inside it: a workspace keeps one tab per page. */
export function forcaTabPageId(page: ForcaTabPage): string {
  return page.kind === 'page' ? page.page : page.kind
}

const SIMPLE_PAGE_TITLES: Record<ForcaTabSimplePage, () => string> = {
  links: () => translate('fleet.forcaUrl.linksTitle', 'Links'),
  skills: () => translate('fleet.forcaUrl.skillsTitle', 'Skills'),
  automations: () => translate('fleet.forcaUrl.automationsTitle', 'Automations'),
  plugins: () => translate('fleet.forcaUrl.pluginsTitle', 'Plugins')
}

/** The tab title for a Forca page, so the blank webview's "New Tab" never replaces it. */
export function forcaTabPageTitle(url: string): string | null {
  const page = forcaTabPageOf(url)
  if (!page) {
    return null
  }
  switch (page.kind) {
    case 'settings':
      return translate('fleet.forcaUrl.settingsTitle', 'Settings')
    case 'tasks':
      return translate('fleet.forcaUrl.tasksTitle', 'Tasks')
    case 'memory':
      return translate('fleet.forcaUrl.memoryTitle', 'Memory')
    case 'focus':
      return translate('fleet.forcaUrl.focusTitle', 'Focus')
    case 'page':
      return SIMPLE_PAGE_TITLES[page.page]()
  }
}

/** A blank tab's stored address: forca://newtab for the blank page's other forms (FOR-431). */
export function newTabAddress(url: string): string {
  return isBlankBrowserUrl(url) ? FORCA_NEWTAB_URL : url
}

/** True for a Tasks tab's address: forca://tasks, or a task open in it. */
export function isTasksTabAddress(url: string | null | undefined): boolean {
  return Boolean(url) && forcaTabPageOf(url ?? '')?.kind === 'tasks'
}

/**
 * True when an address must not replace a Forca page tab's own: the blank webview under the page
 * reports `about:blank` or the blank data URL when it loads, and a Tasks tab never leaves Tasks
 * (FOR-543: it is the workspace's fixed tab).
 */
export function keepsForcaPageAddress(
  currentUrl: string | null | undefined,
  nextUrl: string
): boolean {
  if (!currentUrl || !forcaTabPageOf(currentUrl)) {
    return false
  }
  return (
    isBlankBrowserUrl(nextUrl) || (isTasksTabAddress(currentUrl) && !isTasksTabAddress(nextUrl))
  )
}
