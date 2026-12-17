// Forca fork: the Hacker News tools' switches in "Aa" (fleet/plans/hacker-news.md). Each tool can be
// turned off for the site; the choice is kept with the site's look.
import { useTranslate } from '@/i18n/use-translate'
import { Switch } from '@/components/ui/switch'
import type { SiteLook } from '../site-look'
import { HN_TOOL_DEFAULTS, HN_TOOLS, type HnTool } from './hn-guest-types'

export function HnToolRows({
  look,
  set
}: {
  look: SiteLook
  set: (patch: Partial<SiteLook>) => void
}): React.JSX.Element {
  const t = useTranslate()
  const labels: Record<HnTool, string> = {
    lines: t('fleet.siteTheme.hn.toolLines', 'Colored depth lines, click to fold'),
    newMarks: t('fleet.siteTheme.hn.toolNewMarks', 'Mark new comments since your last visit'),
    foldOld: t('fleet.siteTheme.hn.toolFoldOld', 'Fold threads with nothing new'),
    keys: t('fleet.siteTheme.hn.toolKeys', 'Keys (j, k, n, ?)'),
    parents: t('fleet.siteTheme.hn.toolParents', 'Show the parent on hover'),
    users: t('fleet.siteTheme.hn.toolUsers', 'User cards and your tags'),
    map: t('fleet.siteTheme.hn.toolMap', 'Thread map'),
    search: t('fleet.siteTheme.hn.toolSearch', 'Search in the thread'),
    loadAll: t('fleet.siteTheme.hn.toolLoadAll', 'Load all pages of a thread'),
    lists: t('fleet.siteTheme.hn.toolLists', 'New comment counts on story lists'),
    beside: t('fleet.siteTheme.hn.toolBeside', 'Article beside the comments'),
    reply: t('fleet.siteTheme.hn.toolReply', 'Reply and edit in place'),
    code: t('fleet.siteTheme.hn.toolCode', 'Show `backticks` as code')
  }
  return (
    <div className="flex flex-col gap-1.5 border-t border-border/60 pt-2" data-hn-tools="">
      <div className="text-xs font-medium text-muted-foreground">
        {t('fleet.siteTheme.hn.tools', 'Hacker News tools')}
      </div>
      {HN_TOOLS.map((tool) => (
        <label key={tool} className="flex items-center justify-between gap-3 text-xs">
          <span>{labels[tool]}</span>
          <Switch
            size="compact"
            data-hn-tool={tool}
            checked={look.extras[tool] ?? HN_TOOL_DEFAULTS[tool]}
            onCheckedChange={(on) => set({ extras: { ...look.extras, [tool]: on } })}
          />
        </label>
      ))}
    </div>
  )
}
