import { Bot, Columns2, Pin } from 'lucide-react'
import { toast } from 'sonner'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { formatUiShortTimeAgo } from '@/i18n/short-time-ago'
import { useNow } from '@/lib/window-activity/use-now'
import { BrowserFavicon } from '@/components/browser-pane/describe-page/browser-favicon'
import { BrowserNewTabRow } from '@/components/browser-pane/new-tab/browser-new-tab-row'
import type { BrowserHistoryEntry } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import { normalizeBrowserHistoryUrl } from '../../../../../shared/workspace-session/workspace-session-browser-history'
import { useWorkspaceAgentLinks } from './agent-links-store'
import { FleetIconAction, FleetLetterBadge, FleetRowWithActions } from './new-tab-ui'
import { openUrlInSplit } from './new-tab-open'
import { hostAndPath } from './OtherTabsSection'
import { defaultPinName, isPinned } from './pins-model'
import { newPinId, useFleetPins } from './pins-store'

const SHOWN_LINKS = 5

/** "Links from agents in this workspace": URLs agents printed or opened, newest first. */
export function AgentLinkRows({
  worktreeId,
  isFolder,
  scope,
  projectName,
  history,
  onOpenUrl
}: {
  worktreeId: string
  isFolder: boolean
  scope: string | null
  projectName: string
  history: readonly BrowserHistoryEntry[]
  onOpenUrl: (url: string) => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const locale = useIntlLocale()
  const links = useWorkspaceAgentLinks(worktreeId).slice(0, SHOWN_LINKS)
  const setPins = useFleetPins((s) => s.setPins)
  const now = useNow(60_000)
  if (links.length === 0) {
    return null
  }
  const historyFor = (url: string): BrowserHistoryEntry | undefined => {
    const key = normalizeBrowserHistoryUrl(url)
    return history.find((entry) => entry.normalizedUrl === key)
  }
  const pin = (url: string, name: string): void => {
    if (isPinned(useFleetPins.getState().pins, scope, url)) {
      toast(t('fleet.browserNewTab.alreadyPinned', 'Already pinned'))
      return
    }
    setPins((list) => [...list, { id: newPinId(), name, url, scope }])
    toast(
      t('fleet.browserNewTab.pinnedHere', 'Pinned “{{name}}” to {{project}}', {
        name,
        project: projectName
      })
    )
  }
  return (
    <>
      <div className="flex items-center gap-1.5 px-3 pt-2 pb-0.5 text-xs text-muted-foreground/80">
        <Bot className="size-3.5" aria-hidden />
        {isFolder
          ? t('fleet.browserNewTab.agentLinksFolder', 'Links from agents in this folder')
          : t('fleet.browserNewTab.agentLinks', 'Links from agents in this workspace')}
      </div>
      {links.map((link) => {
        const entry = historyFor(link.url)
        const title = entry?.title.trim() || defaultPinName(link.url)
        const who = link.agent ?? t('fleet.browserNewTab.anAgent', 'Agent')
        return (
          <FleetRowWithActions
            key={link.url}
            row={
              <BrowserNewTabRow
                icon={
                  entry?.faviconUrl ? (
                    <BrowserFavicon faviconUrl={entry.faviconUrl} className="size-5" />
                  ) : (
                    <FleetLetterBadge name={title} />
                  )
                }
                title={title}
                detail={
                  <>
                    <span className="font-mono">{hostAndPath(link.url)}</span>
                    {` · ${who} · ${formatUiShortTimeAgo(link.at, locale, now)}`}
                  </>
                }
                onOpen={() => onOpenUrl(link.url)}
              />
            }
            actions={
              <>
                <FleetIconAction
                  label={t('fleet.browserNewTab.pinToProject', 'Pin to this project')}
                  onClick={() => pin(link.url, title)}
                >
                  <Pin className="size-3.5" />
                </FleetIconAction>
                <FleetIconAction
                  label={t('fleet.browserNewTab.openInSplit', 'Open in a split')}
                  onClick={() => openUrlInSplit(worktreeId, link.url)}
                >
                  <Columns2 className="size-3.5" />
                </FleetIconAction>
              </>
            }
          />
        )
      })}
    </>
  )
}
