// Forca fork: "Aa" at the top right of the reading view: text size, font, width and theme, for every
// page (fleet/plans/reading-mode.md, step 1), "Show as" to change the shape, kept for the site, with
// "Auto" for the agent's choice (steps 2, 3), and "Always for <site>" (step 3).
import { Minus, Plus } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  READING_SIZES,
  stepReadingSize,
  useReadingLook,
  type ReadingFont,
  type ReadingTheme,
  type ReadingWidth
} from './reading-look'
import { READING_FONTS, READING_THEMES } from './reading-theme'
import type { ReadingShape } from '../../../../shared/fleet/reading/reading-plan'
import { ReadingSiteSwitch } from './ReadingSiteSwitch'

function Row({ label, children }: { label: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-xs text-muted-foreground">{label}</span>
      {children}
    </div>
  )
}

function Segments<T extends string>({
  name,
  value,
  options,
  onChange,
  fill = false,
  grid = false,
  marked
}: {
  name: string
  value: T
  options: { value: T; label: string; style?: React.CSSProperties }[]
  onChange: (value: T) => void
  /** Spread the options over the whole row. */
  fill?: boolean
  /** Three to a row, for a long list. */
  grid?: boolean
  /** An option shown as in use without being picked (the shape "Auto" chose): dotted underline. */
  marked?: T
}): React.JSX.Element {
  return (
    <div
      className={cn(
        'rounded-md bg-accent p-0.5',
        grid ? 'grid grid-cols-3 gap-0.5' : 'flex',
        fill && 'w-full'
      )}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          data-reading-look={`${name}-${option.value}`}
          aria-pressed={value === option.value}
          data-reading-look-marked={
            marked === option.value && value !== option.value ? '' : undefined
          }
          onClick={() => onChange(option.value)}
          style={option.style}
          className={cn(
            'rounded py-0.5 text-xs',
            fill ? 'flex-1 px-1' : 'px-2',
            value === option.value
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground',
            marked === option.value &&
              value !== option.value &&
              'text-foreground underline decoration-dotted underline-offset-2'
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

const ICON_BUTTON =
  'flex size-6 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-40'

type ShapeChoice = ReadingShape | 'auto'

/**
 * `onClosed` gets the keys back to the view, so Esc leaves it next. `picked` is the "Show as" pick
 * (null: "Auto", the agent's choice); `site` is the page's site, null for pages that have none.
 */
export function ReadingLookMenu({
  onClosed,
  shape,
  picked,
  onShape,
  site,
  wiki = false
}: {
  onClosed: () => void
  /** The shape on screen. */
  shape: ReadingShape
  picked: ReadingShape | null
  onShape: (shape: ReadingShape | null) => void
  site: string | null
  /** A wiki article: "Wiki" is one of its shapes (fleet/plans/wikipedia.md). */
  wiki?: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const shapes: { value: ShapeChoice; label: string }[] = [
    { value: 'auto', label: t('fleet.reading.shapeAuto', 'Auto') },
    { value: 'article', label: t('fleet.reading.shapeArticle', 'Article') },
    { value: 'docs', label: t('fleet.reading.shapeDocs', 'Docs') },
    { value: 'thread', label: t('fleet.reading.shapeThread', 'Thread') },
    { value: 'howto', label: t('fleet.reading.shapeHowto', 'How-to') },
    { value: 'product', label: t('fleet.reading.shapeProduct', 'Product') },
    { value: 'paper', label: t('fleet.reading.shapePaper', 'Paper') },
    { value: 'news', label: t('fleet.reading.shapeNews', 'News') },
    ...(wiki ? [{ value: 'wiki' as const, label: t('fleet.reading.shapeWiki', 'Wiki') }] : []),
    { value: 'plain', label: t('fleet.reading.shapePlain', 'Plain') }
  ]
  const look = useReadingLook((s) => s.look)
  const setLook = useReadingLook((s) => s.setLook)
  const themes: { value: ReadingTheme; label: string }[] = [
    { value: 'light', label: t('fleet.reading.themeLight', 'Light') },
    { value: 'sepia', label: t('fleet.reading.themeSepia', 'Sepia') },
    { value: 'dark', label: t('fleet.reading.themeDark', 'Dark') }
  ]
  const fonts: { value: ReadingFont; label: string; style: React.CSSProperties }[] = [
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
  const widths: { value: ReadingWidth; label: string }[] = [
    { value: 'narrow', label: t('fleet.reading.narrow', 'Narrow') },
    { value: 'medium', label: t('fleet.reading.medium', 'Medium') },
    { value: 'wide', label: t('fleet.reading.wide', 'Wide') }
  ]
  const label = t('fleet.reading.look', 'Text and theme')
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-reading-look-button=""
          aria-label={label}
          title={label}
          className="rounded-md px-2 py-1 text-[13px] text-[color:var(--rd-muted)] hover:bg-[color:var(--rd-code-bg)] hover:text-[color:var(--rd-fg)] data-[state=open]:bg-[color:var(--rd-code-bg)]"
          style={{ fontFamily: READING_FONTS.serif }}
        >
          Aa
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={6}
        className="w-80"
        data-reading-look-menu=""
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          requestAnimationFrame(onClosed)
        }}
      >
        <div className="flex flex-col gap-3 p-3">
          <Row label={t('fleet.reading.size', 'Size')}>
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-reading-look="size-down"
                aria-label={t('fleet.reading.smaller', 'Smaller text')}
                disabled={look.size <= READING_SIZES[0]}
                onClick={() => setLook({ size: stepReadingSize(look.size, -1) })}
                className={ICON_BUTTON}
              >
                <Minus className="size-3.5" />
              </button>
              <span className="w-7 text-center text-xs tabular-nums">{look.size}</span>
              <button
                type="button"
                data-reading-look="size-up"
                aria-label={t('fleet.reading.larger', 'Larger text')}
                disabled={look.size >= (READING_SIZES.at(-1) ?? look.size)}
                onClick={() => setLook({ size: stepReadingSize(look.size, 1) })}
                className={ICON_BUTTON}
              >
                <Plus className="size-3.5" />
              </button>
            </div>
          </Row>
          <Row label={t('fleet.reading.font', 'Font')}>
            <Segments
              name="font"
              value={look.font}
              options={fonts}
              onChange={(font) => setLook({ font })}
            />
          </Row>
          <Row label={t('fleet.reading.width', 'Width')}>
            <Segments
              name="width"
              value={look.width}
              options={widths}
              onChange={(width) => setLook({ width })}
            />
          </Row>
          <Row label={t('fleet.reading.theme', 'Theme')}>
            <div className="flex gap-2">
              {themes.map((theme) => (
                <button
                  key={theme.value}
                  type="button"
                  data-reading-look={`theme-${theme.value}`}
                  aria-label={theme.label}
                  title={theme.label}
                  aria-pressed={look.theme === theme.value}
                  onClick={() => setLook({ theme: theme.value })}
                  className="size-6 rounded-full border border-foreground/15 ring-offset-2 ring-offset-popover aria-pressed:ring-2 aria-pressed:ring-ring"
                  style={{ background: READING_THEMES[theme.value].bg }}
                />
              ))}
            </div>
          </Row>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs text-muted-foreground">
              {t('fleet.reading.showAs', 'Show as')}
            </span>
            <Segments
              name="shape"
              value={picked ?? 'auto'}
              marked={shape}
              options={shapes}
              onChange={(choice) => onShape(choice === 'auto' ? null : choice)}
              fill
              grid
            />
          </div>
          {site ? <ReadingSiteSwitch site={site} onForget={() => picked && onShape(null)} /> : null}
        </div>
      </PopoverContent>
    </Popover>
  )
}
