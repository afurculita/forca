import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { useTranslate } from '@/i18n/use-translate'
import type { ArcRule, ArcRulesRead } from '../../../../../shared/fleet/link-routing'
import { useSpaceList } from '../../spaces/space-data'
import { ruleMatchText } from '../link-reason-text'
import { useLinkRouting } from '../link-routing-store'
import { RuleTargetSelect } from './RuleTargetSelect'
import { useArcOffer } from '../arc-offer'
import { arcImportRows, rulesToImport, type ArcImportRow } from './rule-target'

/**
 * Forca fork (fleet/plans/link-routing.md, "Import from Arc"): Arc's Air Traffic Control routes,
 * each with a Forca place. Arc spaces are matched to Forca spaces by name; the rest start as
 * "Don't import" until you pick a place.
 */

type Loaded = { kind: 'loading' } | ArcRulesRead

/** Arc keeps one route per match and destination, so the pair names a row. */
function arcRuleKey({ rule }: ArcImportRow): string {
  const { destination } = rule
  const to = destination.kind === 'space' ? destination.arcSpaceId : destination.kind
  return `${rule.match.kind}:${rule.match.value}:${to}`
}

function ArcDestination({ rule }: { rule: ArcRule }): React.JSX.Element {
  const t = useTranslate()
  const { destination } = rule
  const text =
    destination.kind === 'most-recent'
      ? t('fleet.linkRouting.arc.mostRecent', "Arc's most recent space")
      : destination.kind === 'little-arc'
        ? t('fleet.linkRouting.arc.littleArc', 'Little Arc')
        : destination.arcSpaceName
          ? t('fleet.linkRouting.arc.space', 'Arc space {{name}}', {
              name: destination.arcSpaceName
            })
          : t('fleet.linkRouting.arc.gone', 'An Arc space that no longer exists')
  return <span className="text-xs text-muted-foreground">{text}</span>
}

export function ArcImportDialog({
  open,
  onOpenChange
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}): React.JSX.Element {
  const t = useTranslate()
  const spaces = useSpaceList()
  const existing = useLinkRouting((state) => state.rules)
  const addRules = useLinkRouting((state) => state.addRules)
  const [loaded, setLoaded] = useState<Loaded>({ kind: 'loading' })
  // The places you picked, by row; rows you did not touch keep the first guess.
  const [choices, setChoices] = useState<Record<number, string>>({})

  useEffect(() => {
    if (!open) {
      return
    }
    let cancelled = false
    setLoaded({ kind: 'loading' })
    setChoices({})
    const api = window.api.fleet?.linkRouting
    const read: Promise<ArcRulesRead> = api ? api.readArcRules() : Promise.resolve({ found: false })
    void read.then(
      (result) => !cancelled && setLoaded(result),
      () => !cancelled && setLoaded({ found: false })
    )
    return () => {
      cancelled = true
    }
  }, [open])

  const rows: ArcImportRow[] = useMemo(() => {
    if (!('found' in loaded) || !loaded.found) {
      return []
    }
    return arcImportRows(loaded.rules, spaces, existing).map((row, index) => ({
      ...row,
      choice: choices[index] ?? row.choice
    }))
  }, [loaded, spaces, existing, choices])
  const toImport = rulesToImport(rows)
  const setChoice = (index: number, choice: string): void =>
    setChoices((current) => ({ ...current, [index]: choice }))
  const importRules = (): void => {
    addRules(toImport)
    useArcOffer.getState().finish()
    toast.success(
      t('fleet.linkRouting.arc.imported', 'Imported {{count}} rules from Arc', {
        count: toImport.length,
        defaultValue_one: 'Imported {{count}} rule from Arc'
      })
    )
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl" data-testid="fleet-arc-import">
        <DialogHeader>
          <DialogTitle>{t('fleet.linkRouting.arc.title', 'Import rules from Arc')}</DialogTitle>
          <DialogDescription>
            {t(
              'fleet.linkRouting.arc.description',
              'Your Air Traffic Control routes from Arc. Pick where each one goes in Forca.'
            )}
          </DialogDescription>
        </DialogHeader>
        {'kind' in loaded ? (
          <p className="text-sm text-muted-foreground">
            {t('fleet.linkRouting.arc.loading', 'Reading Arc…')}
          </p>
        ) : !loaded.found ? (
          <p className="text-sm text-muted-foreground">
            {t(
              'fleet.linkRouting.arc.notFound',
              'No Arc routes on this Mac. Arc keeps them in ~/Library/Application Support/Arc.'
            )}
          </p>
        ) : (
          <div className="scrollbar-sleek max-h-[50vh] overflow-y-auto">
            <ul>
              {rows.map((row, index) => (
                <li
                  key={arcRuleKey(row)}
                  data-testid="fleet-arc-rule"
                  className="flex items-center gap-3 border-b border-border/60 py-2 last:border-b-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{ruleMatchText(t, row.rule.match)}</p>
                    {row.duplicate ? (
                      <span className="text-xs text-muted-foreground">
                        {t('fleet.linkRouting.arc.duplicate', 'Already a rule here')}
                      </span>
                    ) : (
                      <ArcDestination rule={row.rule} />
                    )}
                  </div>
                  <RuleTargetSelect
                    value={row.choice}
                    allowSkip
                    onChange={(choice) => setChoice(index, choice)}
                    ariaLabel={t('fleet.linkRouting.rules.sendTo', 'Send to')}
                  />
                </li>
              ))}
            </ul>
            {loaded.skipped > 0 ? (
              <p className="pt-2 text-xs text-muted-foreground">
                {t(
                  'fleet.linkRouting.arc.unreadable',
                  '{{count}} Arc routes use options Forca cannot read yet and were left out.',
                  { count: loaded.skipped }
                )}
              </p>
            ) : null}
          </div>
        )}
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            {t('fleet.linkRouting.arc.cancel', 'Cancel')}
          </Button>
          <Button type="button" disabled={toImport.length === 0} onClick={importRules}>
            {toImport.length === 0
              ? t('fleet.linkRouting.arc.nothing', 'Nothing to import')
              : t('fleet.linkRouting.arc.import', 'Import {{count}} rules', {
                  count: toImport.length,
                  defaultValue_one: 'Import {{count}} rule'
                })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
