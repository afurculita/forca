// Forca fork: "Aa" in the URL field (fleet/plans/site-themes.md). It shows where a site theme is on,
// or where a recipe exists for the site, and opens a menu that picks how the site shows (as served,
// with its theme, or in the reading view) and sets the theme's look for that site.
import { ALargeSmall, Minus, Plus } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Switch } from '@/components/ui/switch'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { closeReading, openReading } from '../reading-actions'
import { ICON_BUTTON, Row, Segments } from '../ReadingLookControls'
import { useReadingPrefs } from '../reading-prefs'
import { readingSiteKey, type SiteMode } from '../reading-sites'
import { useReading } from '../reading-store'
import { READING_FONTS, READING_THEMES } from '../reading-theme'
import {
  SITE_FOLDS,
  SITE_SIZES,
  stepSiteSize,
  type SiteColors,
  type SiteFont,
  type SiteLook,
  type SiteWidth
} from './site-look'
import { HnToolRows } from './hn/HnToolRows'
import { GoogleToolRows } from './google/GoogleToolRows'
import { SocialToolRows } from './social/SocialToolRows'
import { isSocialSite } from './social/social-types'
import { siteRecipeFor } from './site-theme-recipes'
import { patchSiteLook, pickSiteMode, useSiteTheme, type ActiveSiteTheme } from './site-theme-state'

function LookRows({
  host,
  pageId,
  theme
}: {
  host: string
  pageId: string
  theme: ActiveSiteTheme
}): React.JSX.Element {
  const t = useTranslate()
  const { look, recipe } = theme
  const set = (patch: Partial<SiteLook>): void => patchSiteLook(host, look, patch)
  const siteLabel = t('fleet.siteTheme.site', 'Site')
  const fonts: { value: SiteFont; label: string; style?: React.CSSProperties }[] = [
    { value: 'site', label: siteLabel },
    {
      value: 'serif',
      label: t('fleet.reading.serif', 'Serif'),
      style: { fontFamily: READING_FONTS.serif }
    },
    {
      value: 'sans',
      label: t('fleet.reading.sans', 'Sans'),
      style: { fontFamily: READING_FONTS.sans }
    }
  ]
  const widths: { value: SiteWidth; label: string }[] = [
    { value: 'site', label: siteLabel },
    { value: 'narrow', label: t('fleet.reading.narrow', 'Narrow') },
    { value: 'medium', label: t('fleet.reading.medium', 'Medium') },
    { value: 'wide', label: t('fleet.reading.wide', 'Wide') }
  ]
  const colors: { value: SiteColors; label: string }[] = [
    { value: 'site', label: siteLabel },
    { value: 'light', label: t('fleet.reading.themeLight', 'Light') },
    { value: 'sepia', label: t('fleet.reading.themeSepia', 'Sepia') },
    { value: 'dark', label: t('fleet.reading.themeDark', 'Dark') }
  ]
  const folds = SITE_FOLDS.map((depth) => ({
    value: String(depth),
    label: depth === 0 ? t('fleet.siteTheme.foldOff', 'Off') : String(depth)
  }))
  return (
    <>
      {recipe.supports.text !== false ? (
        <>
          <Row label={t('fleet.reading.size', 'Size')}>
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-site-theme="size-down"
                aria-label={t('fleet.reading.smaller', 'Smaller text')}
                disabled={look.size <= SITE_SIZES[0]}
                onClick={() => set({ size: stepSiteSize(look.size, -1) })}
                className={ICON_BUTTON}
              >
                <Minus className="size-3.5" />
              </button>
              <span className="w-7 text-center text-xs tabular-nums" data-site-theme-size="">
                {look.size}
              </span>
              <button
                type="button"
                data-site-theme="size-up"
                aria-label={t('fleet.reading.larger', 'Larger text')}
                disabled={look.size >= (SITE_SIZES.at(-1) ?? look.size)}
                onClick={() => set({ size: stepSiteSize(look.size, 1) })}
                className={ICON_BUTTON}
              >
                <Plus className="size-3.5" />
              </button>
            </div>
          </Row>
          <Row label={t('fleet.reading.font', 'Font')}>
            <Segments
              name="site-font"
              value={look.font}
              options={fonts}
              onChange={(font) => set({ font })}
            />
          </Row>
        </>
      ) : null}
      {recipe.supports.width ? (
        <Row label={t('fleet.reading.width', 'Width')}>
          <Segments
            name="site-width"
            value={look.width}
            options={widths}
            onChange={(width) => set({ width })}
          />
        </Row>
      ) : null}
      {recipe.supports.colors ? (
        <Row label={t('fleet.siteTheme.colors', 'Colors')}>
          <div className="flex gap-2">
            {colors.map((option) => (
              <button
                key={option.value}
                type="button"
                data-site-theme={`colors-${option.value}`}
                aria-label={option.label}
                title={option.label}
                aria-pressed={look.colors === option.value}
                onClick={() => set({ colors: option.value })}
                className="flex size-6 items-center justify-center rounded-full border border-foreground/15 text-[9px] text-muted-foreground ring-offset-2 ring-offset-popover aria-pressed:ring-2 aria-pressed:ring-ring"
                style={
                  option.value === 'site'
                    ? undefined
                    : { background: READING_THEMES[option.value].bg }
                }
              >
                {option.value === 'site' ? <ALargeSmall aria-hidden className="size-3" /> : null}
              </button>
            ))}
          </div>
        </Row>
      ) : null}
      {recipe.supports.fold ? (
        <Row label={t('fleet.siteTheme.fold', 'Fold replies deeper than')}>
          <Segments
            name="site-fold"
            value={String(look.fold)}
            options={folds}
            onChange={(depth) => set({ fold: Number(depth) })}
          />
        </Row>
      ) : null}
      {recipe.supports.poster ? (
        <Row label={t('fleet.siteTheme.markPoster', 'Mark the poster’s replies')}>
          <Switch
            size="compact"
            data-site-theme="poster"
            checked={look.markPoster}
            onCheckedChange={(markPoster) => set({ markPoster })}
          />
        </Row>
      ) : null}
      {recipe.supports.tools ? (
        recipe.id === 'google' ? (
          <GoogleToolRows look={look} set={set} />
        ) : isSocialSite(recipe.id) ? (
          <SocialToolRows site={recipe.id} pageId={pageId} look={look} set={set} />
        ) : (
          <HnToolRows look={look} set={set} />
        )
      ) : null}
      <button
        type="button"
        data-site-theme="reset"
        onClick={() => patchSiteLook(host, look, null)}
        className="self-start text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
      >
        {t('fleet.siteTheme.reset', 'Reset this site’s look')}
      </button>
    </>
  )
}

export function SiteThemeButton({
  pageId,
  url
}: {
  pageId: string
  url: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const host = readingSiteKey(url)
  const theme = useSiteTheme(url)
  const themesOn = useReadingPrefs((s) => s.themes)
  const readerOn = useReadingPrefs((s) => s.enabled)
  const readable = useReading((s) => s.readable[pageId] === true)
  const readerOpen = useReading((s) => s.open[pageId] !== undefined)
  if (!host || !themesOn || (!theme && !siteRecipeFor(host))) {
    return null
  }
  const mode: SiteMode = readerOpen ? 'reader' : theme ? 'theme' : 'original'
  const modes: { value: SiteMode; label: string }[] = [
    { value: 'original', label: t('fleet.siteTheme.original', 'Original') },
    { value: 'theme', label: t('fleet.siteTheme.theme', 'Theme') },
    ...(readerOn && (readable || readerOpen)
      ? [{ value: 'reader' as const, label: t('fleet.siteTheme.reader', 'Reading view') }]
      : [])
  ]
  const onMode = (next: SiteMode): void => {
    pickSiteMode(host, next)
    if (next === 'reader') {
      if (!readerOpen) {
        void openReading(pageId)
      }
    } else if (readerOpen) {
      closeReading(pageId)
    }
  }
  const label = t('fleet.siteTheme.button', 'Site theme for {{site}}', { site: host })
  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button
              type="button"
              size="xs"
              variant="muted-field-icon"
              data-site-theme-button=""
              aria-label={label}
              aria-pressed={theme !== null}
            >
              <ALargeSmall aria-hidden className="size-3.5" />
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={6}>
          {label}
        </TooltipContent>
      </Tooltip>
      <PopoverContent align="end" sideOffset={6} className="w-80" data-site-theme-menu="">
        <div className="scrollbar-sleek flex max-h-[80vh] flex-col gap-3 overflow-y-auto p-3">
          <div className="flex flex-col gap-1.5">
            <span className="truncate text-xs text-muted-foreground" title={host}>
              {t('fleet.siteTheme.showSite', 'Show {{site}}', { site: host })}
            </span>
            <Segments name="site-mode" value={mode} options={modes} onChange={onMode} fill />
          </div>
          {theme && mode === 'theme' ? (
            <LookRows host={host} pageId={pageId} theme={theme} />
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  )
}
