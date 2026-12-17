import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { translate } from '@/i18n/i18n'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { activateBrowserWorkspaceTab } from '@/lib/browser/workspace/browser-workspace-tab-activation'
import { ensureHomeFolder } from '../../spaces/space-home'
import { ensurePersonalSpace } from '../../spaces/personal-space'
import type { BrowserWorkspace } from '../../../../../shared/browser/workspaces/browser-workspace-types'

/**
 * Opens a page as an ordinary tab of a workspace and shows it. Null when it could not. `quiet`
 * adds the tab without showing it or leaving the screen you are on (link routing step 6).
 */
export function openTabIn(
  worktreeId: string,
  url: string,
  options: {
    focusAddressBar?: boolean
    quiet?: boolean
    /** A browser profile or container to open in (link routing step 7); else Settings decides. */
    profile?: { sessionProfileId: string; sessionPartition: string }
  } = {}
): BrowserWorkspace | null {
  const tab = useAppStore.getState().createBrowserTab(worktreeId, url, {
    title: options.focusAddressBar
      ? translate('auto.components.Terminal.37da0d736f', 'New Browser Tab')
      : undefined,
    focusAddressBar: options.focusAddressBar,
    browserRuntimeEnvironmentId: null,
    ...(options.quiet ? { activate: false } : {}),
    ...options.profile
  })
  if (!tab || options.quiet) {
    return tab ?? null
  }
  if (useAppStore.getState().activeWorktreeId !== worktreeId) {
    activateAndRevealWorkspace(worktreeId)
  }
  activateBrowserWorkspaceTab({ worktreeId, workspaceId: tab.id })
  return tab
}

/** The sidebar's "+": a new page in the workspace on screen. */
export function openNewTabHere(): void {
  const state = useAppStore.getState()
  if (state.activeWorktreeId) {
    openTabIn(state.activeWorktreeId, state.browserDefaultUrl ?? 'about:blank', {
      focusAddressBar: true
    })
  }
}

/**
 * A link from another app that no clue placed (`fleet/link-routing/land-link.ts`): a tab of the
 * workspace on screen. With no workspace open it goes to the Personal space's folder.
 */
export async function openOutsideLink(url: string): Promise<void> {
  const active = useAppStore.getState().activeWorktreeId
  if (active && openTabIn(active, url)) {
    return
  }
  const personal = await ensurePersonalSpace()
  const folder = personal ? await ensureHomeFolder(personal) : null
  if (!folder || !openTabIn(folder, url)) {
    toast.error('Could not open the link', { description: url })
  }
}
