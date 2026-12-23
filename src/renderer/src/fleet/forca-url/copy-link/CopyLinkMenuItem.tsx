// Forca fork (FOR-425): "Copy Link" in tab, row and pane menus (fleet/plans/forca-urls.md).
import { Link } from 'lucide-react'
import { ContextMenuItem } from '@/components/ui/context-menu'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import type { TabReference } from '@/components/tab-bar/pane-actions/tab-reference'
import { chatPaneKeySessionId } from '../../../../../shared/agent-session/view/chat-pane-address'
import { chatLink, copyForcaLink, linkForTabReference, workspaceLink } from './tab-link'
import type { Repo } from '../../../../../shared/repository/repo-types'
import { projectLink } from '../forca-url-project'

export function CopyLinkMenuItem({
  url,
  menuKind = 'dropdown'
}: {
  url: string | null
  menuKind?: 'dropdown' | 'context'
}): React.JSX.Element | null {
  const t = useTranslate()
  if (!url) {
    return null
  }
  const Item = menuKind === 'context' ? ContextMenuItem : DropdownMenuItem
  return (
    <Item data-forca-copy-link onSelect={() => void copyForcaLink(url)}>
      <Link className="size-3.5 shrink-0" />
      {t('fleet.forcaUrl.copyLink', 'Copy Link')}
    </Item>
  )
}

/** Next to upstream's Copy Tab ID, from the same reference. */
export function CopyTabLinkMenuItem({
  reference,
  menuKind
}: {
  reference: TabReference
  menuKind?: 'dropdown' | 'context'
}): React.JSX.Element | null {
  return <CopyLinkMenuItem url={linkForTabReference(reference)} menuKind={menuKind} />
}

/** In a workspace's right-click menu: `forca://workspace/<id>`. */
export function CopyWorkspaceLinkMenuItem({
  worktreeId
}: {
  worktreeId: string
}): React.JSX.Element | null {
  return <CopyLinkMenuItem url={workspaceLink(worktreeId)} />
}

/** A chat's link (FOR-521), from its session id or a chat pane key; nothing for a terminal agent. */
export function CopyChatLinkMenuItem({
  sessionId,
  paneKey,
  menuKind
}: {
  sessionId?: string | null
  paneKey?: string | null
  menuKind?: 'dropdown' | 'context'
}): React.JSX.Element | null {
  const id = sessionId ?? (paneKey ? chatPaneKeySessionId(paneKey) : null)
  return <CopyLinkMenuItem url={id ? chatLink(id) : null} menuKind={menuKind} />
}

/** In a project's menu (FOR-522): `forca://project/<slug>`. */
export function CopyProjectLinkMenuItem({
  repo
}: {
  repo: Pick<Repo, 'path' | 'gitRemoteIdentity'>
}): React.JSX.Element | null {
  return <CopyLinkMenuItem url={projectLink(repo)} />
}
