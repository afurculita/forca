// Forca fork: a calm site's feed, replaced by one search box (fleet/plans/focus-tools.md, step 3,
// variant A). The search goes to the site's own search; "Show feed once" lets this page show it
// until the tab leaves the feed.
import { useState } from 'react'
import { Leaf, Search } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { calmSearchUrl, type CalmSite } from '../../../../shared/fleet/focus/calm-rules'
import { FOCUS_MOOD_PRESETS, type FocusMood } from '../../../../shared/fleet/focus/focus-session'
import { openFocusPopover } from './focus-actions'
import { navigatePage } from './focus-site-actions'
import { useCalm } from './calm-store'
import { useFocus } from './focus-store'

export function CalmFeedCard({
  pageId,
  url,
  site
}: {
  pageId: string
  url: string
  site: CalmSite
}): React.JSX.Element {
  const t = useTranslate()
  const mood: FocusMood = useFocus((state) => state.session?.mood ?? 'learn')
  const [from, to] = FOCUS_MOOD_PRESETS[mood].colors
  const [words, setWords] = useState('')
  const hidden =
    site.id === 'youtube'
      ? t('fleet.focus.calmHiddenYoutube', 'Feed, Shorts and suggestions are hidden')
      : t('fleet.focus.calmHidden', 'The feed and suggestions are hidden')

  return (
    <div
      className="flex h-full w-full items-center justify-center bg-background p-6 text-foreground"
      style={{ backgroundImage: `radial-gradient(circle at 50% 50%, ${from}24, transparent 65%)` }}
      data-forca-calm-feed={site.id}
    >
      <div className="flex w-full max-w-[420px] flex-col items-center gap-3 text-center">
        <Leaf size={22} style={{ color: to }} aria-hidden />
        <form
          className="flex w-full items-center gap-2 rounded-full border border-border bg-card px-4 py-2 shadow-sm focus-within:border-transparent"
          style={{ outlineColor: from }}
          data-forca-calm-search-form=""
          onSubmit={(event) => {
            event.preventDefault()
            if (words.trim()) {
              navigatePage(pageId, calmSearchUrl(site, words))
            }
          }}
        >
          <Search size={14} className="shrink-0 text-muted-foreground" aria-hidden />
          <input
            value={words}
            onChange={(event) => setWords(event.target.value)}
            placeholder={t('fleet.focus.calmSearch', 'Search {{site}} for what you came for', {
              site: site.name
            })}
            aria-label={t('fleet.focus.calmSearch', 'Search {{site}} for what you came for', {
              site: site.name
            })}
            className="min-w-0 flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-muted-foreground"
            data-forca-calm-search=""
          />
        </form>
        <div className="text-[11.5px] text-muted-foreground">{hidden}</div>
        <div className="flex gap-1.5">
          <button
            type="button"
            className="rounded-full border border-border px-3 py-1 text-[11.5px] text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            onClick={() => useCalm.getState().showFeedOnce(pageId, url)}
            data-forca-calm-show-once=""
          >
            {t('fleet.focus.calmShowOnce', 'Show feed once')}
          </button>
          <button
            type="button"
            className="rounded-full border border-border px-3 py-1 text-[11.5px] text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            onClick={() => openFocusPopover('calm')}
            data-forca-calm-settings=""
          >
            {t('fleet.focus.calmSettings', 'Settings')}
          </button>
        </div>
      </div>
    </div>
  )
}
