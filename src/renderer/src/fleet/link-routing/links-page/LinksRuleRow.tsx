import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { ruleMatchText } from '../link-reason-text'
import type { LinkRule } from '../link-rules'
import { useLinkRouting } from '../link-routing-store'
import { RuleTargetSelect } from '../settings/RuleTargetSelect'
import { targetFromValue, targetValue } from '../settings/rule-target'

/**
 * Forca fork (fleet/plans/link-routing-next.md, step 4): one rule on the Links page. It says how
 * it was made, how many links it placed, and when an earlier rule always wins over it.
 */

function SourceLabel({ source }: { source: LinkRule['source'] }): React.JSX.Element | null {
  const t = useTranslate()
  if (source === 'manual') {
    return null
  }
  return (
    <span className="text-[11px] text-muted-foreground">
      {source === 'arc'
        ? t('fleet.linkRouting.rules.fromArc', 'From Arc')
        : t('fleet.linkRouting.rules.learned', 'Learned')}
    </span>
  )
}

/** Order only counts within a tier: learned rules always run after your own (and Arc's). */
function canGoFirst(rule: LinkRule, before: LinkRule): boolean {
  return (rule.source === 'learned') === (before.source === 'learned')
}

export function LinksRuleRow({
  rule,
  hiddenBy,
  note = null
}: {
  rule: LinkRule
  /** An earlier rule that always wins over this one. */
  hiddenBy: LinkRule | null
  /** Why this rule needs you (its space is gone). */
  note?: string | null
}): React.JSX.Element {
  const t = useTranslate()
  const updateRule = useLinkRouting((state) => state.updateRule)
  const removeRule = useLinkRouting((state) => state.removeRule)
  const moveRule = useLinkRouting((state) => state.moveRule)
  const text = ruleMatchText(t, rule.match)
  const uses = rule.uses ?? 0
  const warning =
    note ??
    (hiddenBy
      ? t('fleet.linkRouting.page.hidden', 'Never used: “{{rule}}” comes first', {
          rule: ruleMatchText(t, hiddenBy.match)
        })
      : null)
  return (
    <li
      data-testid="fleet-links-rule"
      className="flex flex-col gap-0.5 border-b border-border/50 py-1.5 last:border-b-0"
    >
      <div className="flex items-center gap-2">
        <Switch
          checked={rule.enabled}
          onCheckedChange={(enabled) => updateRule(rule.id, { enabled })}
          aria-label={t('fleet.linkRouting.rules.on', 'Rule on')}
        />
        <span
          className={cn(
            'min-w-0 flex-1 truncate text-sm',
            !rule.enabled && 'text-muted-foreground'
          )}
          title={text}
        >
          {text}
        </span>
        <SourceLabel source={rule.source} />
        <span
          data-testid="fleet-links-rule-uses"
          className="w-10 text-right font-mono text-[11px] text-muted-foreground tabular-nums"
          title={t('fleet.linkRouting.page.usesTitle', 'Links this rule placed')}
        >
          {t('fleet.linkRouting.page.uses', '{{count}}×', {
            count: uses,
            defaultValue_one: '{{count}}×'
          })}
        </span>
        <RuleTargetSelect
          value={targetValue(rule.target)}
          ariaLabel={t('fleet.linkRouting.rules.sendTo', 'Send to')}
          onChange={(value) => {
            const target = targetFromValue(value)
            if (target) {
              updateRule(rule.id, { target })
            }
          }}
        />
        <Button
          type="button"
          variant="ghost-muted"
          size="icon-xs"
          aria-label={t('fleet.linkRouting.rules.delete', 'Delete rule')}
          onClick={() => removeRule(rule.id)}
        >
          <Trash2 />
        </Button>
      </div>
      {warning ? (
        <p
          data-testid="fleet-links-rule-warning"
          className="flex items-center gap-2 pl-11 text-[12px] text-muted-foreground"
        >
          {warning}
          {hiddenBy && canGoFirst(rule, hiddenBy) ? (
            <Button
              type="button"
              variant="ghost-muted"
              size="sm-notice"
              onClick={() => {
                const rules = useLinkRouting.getState().rules
                moveRule(
                  rules.findIndex((entry) => entry.id === rule.id),
                  rules.findIndex((entry) => entry.id === hiddenBy.id)
                )
              }}
            >
              {t('fleet.linkRouting.page.putFirst', 'Put first')}
            </Button>
          ) : null}
        </p>
      ) : null}
    </li>
  )
}
