import React, { useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import { toast } from 'sonner'
import type { RepoIcon } from '../../../../../shared/repository/appearance/repo-icon'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { RepoMarkTile, useRepoMarkAppearance } from '@/components/repo/RepoMark'
import type { IconSuggestion } from './icon-candidates'
import {
  KEEP,
  iconKey,
  useIconFinder,
  type IconFinder,
  type IconFinderRow
} from './use-icon-finder'

type Translate = ReturnType<typeof useTranslate>

function kindLabel(suggestion: IconSuggestion, t: Translate): string {
  switch (suggestion.kind) {
    case 'logo':
      return t('fleet.spaces.icons.kindLogo', 'Logo')
    case 'favicon':
      return t('fleet.spaces.icons.kindWebsite', 'Website')
    case 'github':
      return t('fleet.spaces.icons.kindGitHub', 'GitHub')
    case 'ai-icon':
      return t('fleet.spaces.icons.kindIcon', 'Icon')
    case 'ai-emoji':
      return t('fleet.spaces.icons.kindEmoji', 'Emoji')
  }
}

function whyText(suggestion: IconSuggestion | null, t: Translate): string {
  if (!suggestion) {
    return t('fleet.spaces.icons.whyKeep', 'Keeps the mark it has now.')
  }
  switch (suggestion.kind) {
    case 'logo':
      return t('fleet.spaces.icons.whyLogo', 'Found {{path}} in the project.', {
        path: suggestion.detail
      })
    case 'favicon':
      return t('fleet.spaces.icons.whyFavicon', 'Favicon of {{host}}, the project’s website.', {
        host: suggestion.detail
      })
    case 'github':
      return t('fleet.spaces.icons.whyGitHub', 'GitHub owner avatar ({{owner}}).', {
        owner: suggestion.detail.split('/')[0] ?? suggestion.detail
      })
    case 'ai-icon':
    case 'ai-emoji':
      return suggestion.detail
        ? t('fleet.spaces.icons.whyAi', 'AI: {{reason}}', { reason: suggestion.detail })
        : t('fleet.spaces.icons.whyAiPlain', 'Picked by AI from the README.')
  }
}

function Choice({
  icon,
  color,
  label,
  selected,
  onSelect,
  title
}: {
  icon: RepoIcon
  color: string
  label: string
  selected: boolean
  onSelect: () => void
  title: string
}): React.JSX.Element {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={title}
      data-forca-icon-choice={label}
      onClick={onSelect}
      className={cn(
        'flex w-12 flex-col items-center gap-1 rounded-md py-1 text-[10px] text-muted-foreground outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring',
        selected && 'text-foreground'
      )}
    >
      {/* The tile draws its own edge with a shadow, so the selection ring sits on a frame around it. */}
      <span
        className={cn(
          'rounded-[11px] p-0.5 ring-inset',
          selected ? 'ring-2 ring-primary' : 'ring-1 ring-transparent'
        )}
      >
        <RepoMarkTile appearance={{ icon, color }} className="size-8 rounded-lg text-lg" />
      </span>
      <span className="max-w-full truncate">{label}</span>
    </button>
  )
}

function ProjectRow({
  row,
  finder
}: {
  row: IconFinderRow
  finder: IconFinder
}): React.JSX.Element {
  const t = useTranslate()
  const { repo } = row
  const current = useRepoMarkAppearance(repo)
  const suggestions = finder.ordered.get(repo.id) ?? []
  const picked = finder.picked(repo.id)
  const choose = (choice: string): void => finder.pick(repo.id, choice)
  const why = !row.findings
    ? row.looking
      ? t('fleet.spaces.icons.looking', 'Looking inside the project…')
      : t('fleet.spaces.icons.waiting', 'Waiting…')
    : suggestions.length === 0
      ? row.findings.aiError
        ? t('fleet.spaces.icons.nothingAiFailed', 'Nothing found. AI pick failed: {{error}}', {
            error: row.findings.aiError
          })
        : t('fleet.spaces.icons.nothing', 'Nothing found.')
      : whyText(picked, t)
  return (
    <div
      data-forca-icon-row={repo.id}
      className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)_minmax(0,14rem)] items-center gap-3 py-2"
    >
      <div className="flex min-w-0 items-center gap-2">
        <RepoMarkTile appearance={current} className="size-6 rounded-md text-sm" />
        <span className="truncate text-sm">{repo.displayName}</span>
      </div>
      <div
        role="radiogroup"
        aria-label={t('fleet.spaces.icons.choicesFor', 'Icon for {{name}}', {
          name: repo.displayName
        })}
        className="flex min-h-12 items-center gap-0.5"
      >
        {row.findings ? (
          <>
            {suggestions.map((suggestion) => (
              <Choice
                key={iconKey(suggestion.icon)}
                icon={suggestion.icon}
                color={current.color}
                label={kindLabel(suggestion, t)}
                title={`${kindLabel(suggestion, t)}: ${whyText(suggestion, t)}`}
                selected={picked !== null && iconKey(picked.icon) === iconKey(suggestion.icon)}
                onSelect={() => choose(iconKey(suggestion.icon))}
              />
            ))}
            <Choice
              icon={current.icon}
              color={current.color}
              label={t('fleet.spaces.icons.kindKeep', 'Keep')}
              title={t('fleet.spaces.icons.whyKeep', 'Keeps the mark it has now.')}
              selected={picked === null}
              onSelect={() => choose(KEEP)}
            />
          </>
        ) : row.looking ? (
          <LoaderCircle className="size-4 animate-spin text-muted-foreground" aria-hidden />
        ) : null}
      </div>
      <p className="line-clamp-2 text-xs text-muted-foreground" data-forca-icon-why>
        {why}
      </p>
    </div>
  )
}

function Progress({ done, total }: { done: number; total: number }): React.JSX.Element {
  const t = useTranslate()
  return (
    <div
      className="flex flex-1 items-center gap-3 text-xs text-muted-foreground"
      data-forca-icon-progress
    >
      <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-300"
          style={{ width: `${total ? (done / total) * 100 : 100}%` }}
        />
      </div>
      <span>
        {t('fleet.spaces.icons.progress', 'Looked at {{done}} of {{total}} projects', {
          done,
          total
        })}
      </span>
    </div>
  )
}

function FinderBody({
  onClose,
  projectId
}: {
  onClose: () => void
  projectId?: string
}): React.JSX.Element {
  const t = useTranslate()
  const [includeWithIcons, setIncludeWithIcons] = useState(false)
  const finder = useIconFinder(includeWithIcons, projectId)
  const [applying, setApplying] = useState(false)
  const count = finder.chosen.length
  const apply = async (): Promise<void> => {
    setApplying(true)
    const saved = await finder.apply().catch(() => 0)
    setApplying(false)
    if (saved > 0) {
      toast.success(
        t('fleet.spaces.icons.applied', 'Gave {{count}} projects an icon.', { count: saved })
      )
    }
    if (saved < count) {
      toast.error(t('fleet.spaces.icons.applyFailed', 'Some icons could not be saved.'))
    }
    onClose()
  }
  return (
    <>
      <DialogHeader>
        <DialogTitle>{t('fleet.spaces.icons.title', 'Find icons')}</DialogTitle>
        <DialogDescription>
          {t(
            'fleet.spaces.icons.description',
            'A small agent looks inside each project for a logo, its website or its GitHub owner, then picks an icon that fits the README. Nothing changes until you press Apply.'
          )}
        </DialogDescription>
      </DialogHeader>
      <div className="flex items-center justify-between gap-3">
        <Progress done={finder.done} total={finder.rows.length} />
        {projectId ? null : (
          <label className="flex shrink-0 items-center gap-2 text-xs">
            <Switch
              checked={includeWithIcons}
              onCheckedChange={setIncludeWithIcons}
              data-forca-icon-include
            />
            {t('fleet.spaces.icons.includeWithIcons', 'Include projects that have an icon')}
          </label>
        )}
      </div>
      <div className="scrollbar-sleek -mx-6 max-h-[55vh] overflow-y-auto px-6" data-forca-icon-rows>
        {finder.rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {t('fleet.spaces.icons.allHaveIcons', 'Every project already has an icon.')}
          </p>
        ) : (
          <div className="divide-y divide-border/60">
            {finder.rows.map((row) => (
              <ProjectRow key={row.repo.id} row={row} finder={finder} />
            ))}
          </div>
        )}
      </div>
      <DialogFooter className="items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">
          {t(
            'fleet.spaces.icons.cost',
            'The AI pick runs on Claude Haiku, about a tenth of a cent per project.'
          )}
        </p>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            {t('fleet.spaces.icons.skip', 'Skip for now')}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={count === 0 || applying}
            onClick={() => void apply()}
            data-forca-icon-apply
          >
            {t('fleet.spaces.icons.apply', 'Apply {{count}} icons', { count })}
          </Button>
        </div>
      </DialogFooter>
    </>
  )
}

/** Forca fork: the "Find icons" review. Mounted only while open, so closing ends the run. */
export function FindIconsDialog({
  open,
  onOpenChange,
  projectId
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Just this project, from its right-click menu (Change Icon…). */
  projectId?: string
}): React.JSX.Element {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl" data-forca-find-icons>
        {open ? <FinderBody onClose={() => onOpenChange(false)} projectId={projectId} /> : null}
      </DialogContent>
    </Dialog>
  )
}
