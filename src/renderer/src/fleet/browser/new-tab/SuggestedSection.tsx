import { Pin } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { appStoreActions } from '@/store/actions'
import { BrowserFavicon } from '@/components/browser-pane/describe-page/browser-favicon'
import { BrowserNewTabTile } from '@/components/browser-pane/new-tab/browser-new-tab-tile'
import type { BrowserHistoryEntry } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import { FleetNewTabSection, FOCUS_RING } from './new-tab-ui'
import { newPinId, useFleetPins } from './pins-store'

export function suggestionLabel(entry: BrowserHistoryEntry): string {
  if (entry.title.trim()) {
    return entry.title
  }
  try {
    return new URL(entry.url).host.replace(/^www\./, '')
  } catch {
    return entry.url
  }
}

/** History tiles, each with "pin to this project" next to upstream's "remove from history". */
export function SuggestedSection({
  entries,
  scope,
  projectName,
  rankedForProject,
  onOpenUrl
}: {
  entries: readonly BrowserHistoryEntry[]
  scope: string | null
  projectName: string
  /** True when the order comes from this project's own visits. */
  rankedForProject: boolean
  onOpenUrl: (url: string) => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const setPins = useFleetPins((s) => s.setPins)
  if (entries.length === 0) {
    return null
  }

  const remove = (entry: BrowserHistoryEntry): void => {
    const removed = appStoreActions.removeBrowserHistoryEntry(entry.normalizedUrl)
    if (!removed) {
      return
    }
    toast(
      t('fleet.browserNewTab.removedFromHistory', 'Removed “{{title}}” from history', {
        title: suggestionLabel(removed)
      }),
      {
        action: {
          label: t('fleet.browserNewTab.undo', 'Undo'),
          onClick: () =>
            appStoreActions.restoreBrowserHistory({
              browserUrlHistory: [removed],
              workspaceDocHistory: []
            })
        }
      }
    )
  }

  const pin = (entry: BrowserHistoryEntry): void => {
    const name = suggestionLabel(entry)
    setPins((list) => [...list, { id: newPinId(), name, url: entry.url, scope }])
    toast(
      t('fleet.browserNewTab.pinnedHere', 'Pinned “{{name}}” to {{project}}', {
        name,
        project: projectName
      })
    )
  }

  return (
    <FleetNewTabSection
      label={t('fleet.browserNewTab.suggested', 'Suggested')}
      detail={
        rankedForProject
          ? t('fleet.browserNewTab.suggestedDetail', 'most used in {{project}} first', {
              project: projectName
            })
          : undefined
      }
    >
      <div className="grid grid-cols-2 gap-2 @md:grid-cols-4">
        {entries.map((entry) => (
          <div key={entry.normalizedUrl} className="group/stile relative min-w-0">
            <BrowserNewTabTile
              icon={
                <BrowserFavicon
                  faviconUrl={entry.faviconUrl}
                  className="size-8"
                  fallbackClassName="text-muted-foreground"
                />
              }
              label={suggestionLabel(entry)}
              tooltip={entry.title.trim() ? `${entry.title} · ${entry.url}` : entry.url}
              onOpen={() => onOpenUrl(entry.url)}
              onRemove={() => remove(entry)}
              removeLabel={t('fleet.browserNewTab.removeSuggestion', 'Remove from history')}
            />
            <button
              type="button"
              aria-label={t('fleet.browserNewTab.pinSuggestion', 'Pin {{name}} to this project', {
                name: suggestionLabel(entry)
              })}
              title={t('fleet.browserNewTab.pinToProject', 'Pin to this project')}
              onClick={() => pin(entry)}
              className={cn(
                'absolute top-1.5 right-7.5 grid size-5 place-items-center rounded-full border border-border bg-popover text-muted-foreground opacity-0 group-focus-within/stile:opacity-100 group-hover/stile:opacity-100 hover:text-foreground [@media(hover:none)]:opacity-100',
                FOCUS_RING
              )}
            >
              <Pin className="size-3" />
            </button>
          </div>
        ))}
      </div>
    </FleetNewTabSection>
  )
}
