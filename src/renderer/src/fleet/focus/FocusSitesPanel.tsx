// Forca fork: the site rules list in the Focus popover (fleet/plans/focus-tools.md, step 2).
import { ArrowLeft, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import {
  FOCUS_DEFAULT_BUDGET_MINUTES,
  focusDayKey,
  normalizeFocusSite,
  type FocusSiteMode,
  type FocusSiteRule
} from '../../../../shared/fleet/focus/focus-sites'
import { focusRulesInOrder, useFocusSites } from './focus-sites-store'

const MODES: readonly FocusSiteMode[] = ['focus', 'always', 'budget']

function useModeName(): (mode: FocusSiteMode) => string {
  const t = useTranslate()
  return (mode) =>
    mode === 'focus'
      ? t('fleet.focus.modeFocus', 'During focus')
      : mode === 'always'
        ? t('fleet.focus.modeAlways', 'Always')
        : t('fleet.focus.modeBudget', 'Minutes a day')
}

function RuleRow({
  rule,
  usedSeconds,
  locked
}: {
  rule: FocusSiteRule
  usedSeconds: number
  locked: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const modeName = useModeName()
  const setRule = useFocusSites((state) => state.setRule)
  const removeRule = useFocusSites((state) => state.removeRule)
  return (
    <div className="flex items-center gap-1.5 text-[12px]" data-forca-focus-rule={rule.site}>
      <span className="min-w-0 flex-1 truncate font-medium">{rule.site}</span>
      <select
        className="h-6 rounded border border-input bg-transparent px-1 text-[11px]"
        value={rule.mode}
        disabled={locked}
        onChange={(event) => {
          const mode = MODES.find((candidate) => candidate === event.target.value)
          if (mode) {
            setRule(rule.id, { mode })
          }
        }}
        aria-label={t('fleet.focus.ruleMode', 'When to block {{site}}', { site: rule.site })}
      >
        {MODES.map((mode) => (
          <option key={mode} value={mode}>
            {modeName(mode)}
          </option>
        ))}
      </select>
      {rule.mode === 'budget' && (
        <span className="flex items-center gap-1 text-[11px] text-muted-foreground tabular-nums">
          {Math.floor(usedSeconds / 60)}/
          <input
            type="number"
            min={1}
            max={600}
            className="h-6 w-11 rounded border border-input bg-transparent px-1 text-[11px]"
            value={rule.minutes}
            disabled={locked}
            onChange={(event) => setRule(rule.id, { minutes: Number(event.target.value) })}
            aria-label={t('fleet.focus.ruleMinutes', 'Minutes a day on {{site}}', {
              site: rule.site
            })}
          />
        </span>
      )}
      {!locked && (
        <button
          type="button"
          className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          onClick={() => removeRule(rule.id)}
          aria-label={t('fleet.focus.ruleRemove', 'Stop blocking {{site}}', { site: rule.site })}
        >
          <X size={12} />
        </button>
      )}
    </div>
  )
}

export function FocusSitesPanel({
  locked,
  onBack
}: {
  locked: boolean
  onBack?: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const modeName = useModeName()
  const rules = useFocusSites((state) => state.rules)
  const usedToday = useFocusSites((state) => state.usage[focusDayKey(Date.now())])
  const addRule = useFocusSites((state) => state.addRule)
  const [draft, setDraft] = useState('')
  const [mode, setMode] = useState<FocusSiteMode>('focus')
  const site = normalizeFocusSite(draft)
  const add = (): void => {
    if (site) {
      addRule(site, mode, mode === 'budget' ? FOCUS_DEFAULT_BUDGET_MINUTES : undefined)
      setDraft('')
    }
  }
  const list = focusRulesInOrder(rules)

  return (
    <div className="flex flex-col gap-2.5" data-forca-focus-sites="">
      <div className="flex items-center gap-1.5">
        {onBack ? (
          <button
            type="button"
            className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            onClick={onBack}
            aria-label={t('fleet.focus.back', 'Back')}
            data-forca-focus-sites-back=""
          >
            <ArrowLeft size={13} />
          </button>
        ) : null}
        <span className="text-[12.5px] font-semibold">
          {t('fleet.focus.sitesTitle', 'Distracting sites')}
        </span>
      </div>
      {list.length === 0 ? (
        <p className="text-[11.5px] text-muted-foreground">
          {t(
            'fleet.focus.sitesEmpty',
            'No sites yet. Add one, or use "Block during focus" in a page\'s ⋯ menu.'
          )}
        </p>
      ) : (
        <div className="flex max-h-56 flex-col gap-1.5 overflow-y-auto scrollbar-sleek">
          {list.map((rule) => (
            <RuleRow
              key={rule.id}
              rule={rule}
              usedSeconds={usedToday?.[rule.id] ?? 0}
              locked={locked}
            />
          ))}
        </div>
      )}
      {locked ? (
        <p className="text-[11px] text-muted-foreground">
          {t('fleet.focus.sitesLocked', 'Locked until the focus time ends.')}
        </p>
      ) : (
        <div className="flex items-center gap-1.5">
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                event.preventDefault()
                add()
              }
            }}
            placeholder={t('fleet.focus.sitePlaceholder', 'youtube.com or x.com/home')}
            className="h-7 min-w-0 flex-1 rounded-md border border-input bg-transparent px-2 text-[12px] outline-none focus-visible:ring-1 focus-visible:ring-ring"
            data-forca-focus-site-input=""
          />
          <select
            className="h-7 rounded-md border border-input bg-transparent px-1 text-[11px]"
            value={mode}
            onChange={(event) => {
              const next = MODES.find((candidate) => candidate === event.target.value)
              if (next) {
                setMode(next)
              }
            }}
            aria-label={t('fleet.focus.newRuleMode', 'When to block it')}
          >
            {MODES.map((option) => (
              <option key={option} value={option}>
                {modeName(option)}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="h-7 rounded-md border border-border px-2 text-[12px] disabled:opacity-40"
            disabled={!site}
            onClick={add}
            data-forca-focus-site-add=""
          >
            {t('fleet.focus.siteAdd', 'Add')}
          </button>
        </div>
      )}
    </div>
  )
}
