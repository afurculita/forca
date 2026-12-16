import { useState } from 'react'
import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { useTranslate } from '@/i18n/use-translate'
import { ruleMatchText } from '../link-reason-text'
import type { LinkRule, LinkRuleMatch } from '../link-rules'
import { useLinkRouting } from '../link-routing-store'
import { RuleTargetSelect } from './RuleTargetSelect'
import { targetFromValue, targetValue } from './rule-target'

/** Forca fork: Settings › Links › Rules. In order; the first rule that is on and matches wins. */

function SourceLabel({ source }: { source: LinkRule['source'] }): React.JSX.Element | null {
  const t = useTranslate()
  if (source === 'manual') {
    return null
  }
  return (
    <span className="rounded-sm bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
      {source === 'arc'
        ? t('fleet.linkRouting.rules.fromArc', 'From Arc')
        : t('fleet.linkRouting.rules.learned', 'Learned')}
    </span>
  )
}

function RuleRow({ rule, index, count }: { rule: LinkRule; index: number; count: number }) {
  const t = useTranslate()
  const updateRule = useLinkRouting((state) => state.updateRule)
  const removeRule = useLinkRouting((state) => state.removeRule)
  const moveRule = useLinkRouting((state) => state.moveRule)
  return (
    <li
      data-testid="fleet-link-rule"
      className="flex items-center gap-2 border-b border-border/60 py-2 last:border-b-0"
    >
      <Switch
        checked={rule.enabled}
        onCheckedChange={(enabled) => updateRule(rule.id, { enabled })}
        aria-label={t('fleet.linkRouting.rules.on', 'Rule on')}
      />
      <span className="min-w-0 flex-1 truncate text-sm" title={ruleMatchText(t, rule.match)}>
        {ruleMatchText(t, rule.match)}
      </span>
      <SourceLabel source={rule.source} />
      <span aria-hidden className="text-muted-foreground">
        →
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
        variant="ghost"
        size="icon-xs"
        disabled={index === 0}
        aria-label={t('fleet.linkRouting.rules.up', 'Move up')}
        onClick={() => moveRule(index, index - 1)}
      >
        <ChevronUp />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        disabled={index === count - 1}
        aria-label={t('fleet.linkRouting.rules.down', 'Move down')}
        onClick={() => moveRule(index, index + 1)}
      >
        <ChevronDown />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={t('fleet.linkRouting.rules.delete', 'Delete rule')}
        onClick={() => removeRule(rule.id)}
      >
        <Trash2 />
      </Button>
    </li>
  )
}

function isMatchKind(value: string): value is LinkRuleMatch['kind'] {
  return value === 'site' || value === 'contains' || value === 'exact'
}

function AddRuleForm(): React.JSX.Element {
  const t = useTranslate()
  const [kind, setKind] = useState<LinkRuleMatch['kind']>('site')
  const [value, setValue] = useState('')
  const [target, setTarget] = useState('on-screen')
  const addRules = useLinkRouting((state) => state.addRules)
  const add = (): void => {
    const parsed = targetFromValue(target)
    if (!value.trim() || !parsed) {
      return
    }
    addRules([{ match: { kind, value: value.trim() }, target: parsed, source: 'manual' }])
    setValue('')
  }
  return (
    <form
      className="flex flex-wrap items-center gap-2 pt-3"
      onSubmit={(event) => {
        event.preventDefault()
        add()
      }}
    >
      <Select value={kind} onValueChange={(next) => isMatchKind(next) && setKind(next)}>
        <SelectTrigger
          size="sm"
          className="w-36"
          aria-label={t('fleet.linkRouting.rules.when', 'When')}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="site">{t('fleet.linkRouting.match.site', 'Site is')}</SelectItem>
          <SelectItem value="contains">
            {t('fleet.linkRouting.match.contains', 'Address contains')}
          </SelectItem>
          <SelectItem value="exact">{t('fleet.linkRouting.match.exact', 'Address is')}</SelectItem>
        </SelectContent>
      </Select>
      <Input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={
          kind === 'site'
            ? t('fleet.linkRouting.rules.sitePlaceholder', 'linear.app/acme')
            : t('fleet.linkRouting.rules.textPlaceholder', 'Text or address')
        }
        aria-label={t('fleet.linkRouting.rules.value', 'Rule text')}
        className="h-8 min-w-40 flex-1"
      />
      <RuleTargetSelect
        value={target}
        onChange={setTarget}
        ariaLabel={t('fleet.linkRouting.rules.sendTo', 'Send to')}
      />
      <Button type="submit" size="sm" disabled={!value.trim()}>
        {t('fleet.linkRouting.rules.add', 'Add rule')}
      </Button>
    </form>
  )
}

export function LinkRulesList(): React.JSX.Element {
  const t = useTranslate()
  const rules = useLinkRouting((state) => state.rules)
  return (
    <div>
      {rules.length === 0 ? (
        <p className="py-2 text-sm text-muted-foreground">
          {t(
            'fleet.linkRouting.rules.empty',
            'No rules yet. Forca still places links it knows; add a rule for the rest, or import your Arc routes.'
          )}
        </p>
      ) : (
        <ul>
          {rules.map((rule, index) => (
            <RuleRow key={rule.id} rule={rule} index={index} count={rules.length} />
          ))}
        </ul>
      )}
      <AddRuleForm />
    </div>
  )
}
