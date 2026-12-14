import React from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { useTranslate } from '@/i18n/use-translate'
import { REPO_COLORS } from '../../../../../shared/repository/appearance/repo-badge-color'
import { useSpaceList } from '../space-data'
import './sidebar-style-preview.css'

/** "spaces": one project in the sidebar at a time. "list": every project in one list. */
export type SidebarStyle = 'spaces' | 'list'

const FALLBACK_COLORS = [REPO_COLORS[6], REPO_COLORS[5], REPO_COLORS[2]]
const LINE_WIDTHS = ['82%', '64%', '74%', '52%']

const PREVIEW_SLOTS = ['first', 'second', 'third'] as const

/** Three colours for the previews: the person's own projects first, then a few defaults. */
function usePreviewColors(): { slot: string; color: string }[] {
  const spaces = useSpaceList()
  const own = spaces.map((space) => space.color).filter((color) => color !== REPO_COLORS[0])
  const colors = [...own, ...FALLBACK_COLORS]
  return PREVIEW_SLOTS.map((slot, index) => ({ slot, color: colors[index] }))
}

function Lines({ count }: { count: number }): React.JSX.Element {
  return (
    <div className="space-y-1.5 px-2.5">
      {LINE_WIDTHS.slice(0, count).map((width) => (
        <div key={width} className="h-1.5 rounded-full bg-foreground/15" style={{ width }} />
      ))}
    </div>
  )
}

/** One space after another slides past, with the dock at the bottom. */
function SpacesPreview({ tall }: { tall: boolean }): React.JSX.Element {
  const colors = usePreviewColors()
  return (
    <div className="flex size-full flex-col overflow-hidden bg-background">
      <div className="min-h-0 flex-1 overflow-hidden">
        <div data-forca-spaces-preview-track className="flex h-full">
          {colors.map(({ slot, color }) => (
            <div
              key={slot}
              className="h-full w-full shrink-0 pt-2.5"
              style={{
                background: `linear-gradient(180deg, color-mix(in srgb, ${color} 28%, transparent), transparent 70%)`
              }}
            >
              <div className="mb-2.5 flex items-center gap-1.5 px-2.5">
                <span className="size-2.5 rounded-[3px]" style={{ background: color }} />
                <span className="h-1.5 w-10 rounded-full bg-foreground/35" />
              </div>
              <Lines count={tall ? 4 : 2} />
            </div>
          ))}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1 border-t border-border px-2.5 py-1.5">
        {colors.map(({ slot, color }, index) => (
          <span
            key={slot}
            data-forca-spaces-preview-dot
            className="size-2.5 rounded-[3px]"
            style={{ background: color, animationDelay: `${index * 3}s` }}
          />
        ))}
      </div>
    </div>
  )
}

/** Every project, one under another. */
function ListPreview({ tall }: { tall: boolean }): React.JSX.Element {
  const colors = usePreviewColors()
  return (
    <div className="size-full space-y-2 overflow-hidden bg-background pt-2.5">
      {colors.map(({ slot }, index) => (
        <div key={slot} className="space-y-1.5">
          <div className="flex items-center gap-1.5 px-2.5">
            <span className="size-2 rounded-[3px] bg-foreground/30" />
            <span className="h-1.5 w-10 rounded-full bg-foreground/35" />
          </div>
          {index === 0 || tall ? <Lines count={2} /> : null}
        </div>
      ))}
    </div>
  )
}

function StyleCard({
  value,
  label,
  description,
  preview,
  selected,
  tall
}: {
  value: SidebarStyle
  label: string
  description: string
  preview: React.ReactNode
  selected: boolean
  tall: boolean
}): React.JSX.Element {
  return (
    <RadioGroupItem value={value} variant="media" data-forca-sidebar-style={value}>
      <div
        aria-hidden
        className={cn(
          'border-b border-border bg-muted/40 transition-colors group-data-[state=checked]:bg-muted/70',
          tall ? 'h-52 p-5' : 'h-28 p-3'
        )}
      >
        <div
          className={cn(
            'mx-auto h-full overflow-hidden rounded-lg border border-border shadow-sm',
            tall ? 'w-[62%]' : 'w-[70%]'
          )}
        >
          {preview}
        </div>
      </div>
      <div
        className={cn('flex flex-1 flex-col gap-1', tall ? 'px-5 pt-4 pb-5' : 'px-4 pt-3 pb-3.5')}
      >
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          {label}
          <span
            className={cn(
              'ml-auto grid size-4 shrink-0 place-items-center rounded-full border transition-colors',
              selected ? 'border-foreground bg-foreground text-background' : 'border-input'
            )}
          >
            {selected ? <Check className="size-2.5" strokeWidth={3.5} /> : null}
          </span>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
      </div>
    </RadioGroupItem>
  )
}

/** Forca fork: the two sidebar styles as cards with a moving preview (Settings and onboarding). */
export function SidebarStyleCards({
  value,
  onChange,
  tall = false
}: {
  value: SidebarStyle
  onChange: (value: SidebarStyle) => void
  /** Onboarding's larger cards. */
  tall?: boolean
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <RadioGroup
      value={value}
      onValueChange={(next) => {
        if (next === 'spaces' || next === 'list') {
          onChange(next)
        }
      }}
      layout="cards"
      aria-label={t('fleet.spaces.settings.sidebarStyle', 'Sidebar style')}
    >
      <StyleCard
        value="spaces"
        label={t('fleet.spaces.settings.oneAtATime', 'One project at a time')}
        description={t(
          'fleet.spaces.settings.oneAtATimeDescription',
          'The sidebar shows one project as a space. Swipe or click the dock to move to the next space.'
        )}
        preview={<SpacesPreview tall={tall} />}
        selected={value === 'spaces'}
        tall={tall}
      />
      <StyleCard
        value="list"
        label={t('fleet.spaces.settings.allInOneList', 'All projects in one list')}
        description={t(
          'fleet.spaces.settings.allInOneListDescription',
          'Every project and its workspaces, one under another.'
        )}
        preview={<ListPreview tall={tall} />}
        selected={value === 'list'}
        tall={tall}
      />
    </RadioGroup>
  )
}
