import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { useTranslate } from '@/i18n/use-translate'
import type { LinkRuleMatch } from '../link-rules'
import { useLinkRouting, type KnownSender } from '../link-routing-store'
import { RuleTargetSelect } from './RuleTargetSelect'
import { targetFromValue } from './rule-target'

/**
 * Forca fork: Settings › Links › Rules, the "add a rule" row. A rule matches the site or address,
 * or the app a link came from and its window title (fleet/plans/link-routing.md, step 3).
 */

type MatchKind = LinkRuleMatch['kind']

function isMatchKind(value: string): value is MatchKind {
  return (
    value === 'site' ||
    value === 'contains' ||
    value === 'exact' ||
    value === 'sender-app' ||
    value === 'sender-title'
  )
}

/** The rule the form describes, or null while something is missing. */
function formMatch(
  kind: MatchKind,
  text: string,
  sender: KnownSender | undefined
): LinkRuleMatch | null {
  const value = text.trim()
  if (kind === 'sender-app') {
    return sender ? { kind, app: sender.app, name: sender.name } : null
  }
  if (!value) {
    return null
  }
  if (kind === 'sender-title') {
    return sender ? { kind, app: sender.app, name: sender.name, value } : null
  }
  return { kind, value }
}

/** Select value for "no app", in Try a link. */
export const NO_SENDER = 'none'

/** Apps that sent links lately. With `noneLabel`, "no app" can be picked too. */
export function SenderSelect({
  value,
  onChange,
  noneLabel
}: {
  value: string
  onChange: (app: string) => void
  noneLabel?: string
}): React.JSX.Element {
  const t = useTranslate()
  const senders = useLinkRouting((state) => state.senders)
  return (
    <Select value={value} onValueChange={onChange} disabled={senders.length === 0 && !noneLabel}>
      <SelectTrigger
        size="sm"
        className="w-40"
        aria-label={t('fleet.linkRouting.rules.senderApp', 'App')}
      >
        <SelectValue
          placeholder={
            senders.length === 0
              ? t('fleet.linkRouting.rules.noSenders', 'No apps yet')
              : t('fleet.linkRouting.rules.pickSender', 'Pick an app')
          }
        />
      </SelectTrigger>
      <SelectContent>
        {noneLabel ? <SelectItem value={NO_SENDER}>{noneLabel}</SelectItem> : null}
        {senders.map((sender) => (
          <SelectItem key={sender.app} value={sender.app}>
            {sender.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** `fixedTarget`: the Links page's space sections add rules for their own space only. */
export function AddRuleForm({
  fixedTarget = null
}: { fixedTarget?: string | null } = {}): React.JSX.Element {
  const t = useTranslate()
  const [kind, setKind] = useState<MatchKind>('site')
  const [value, setValue] = useState('')
  const [app, setApp] = useState('')
  const [picked, setTarget] = useState('on-screen')
  const target = fixedTarget ?? picked
  const addRules = useLinkRouting((state) => state.addRules)
  const senders = useLinkRouting((state) => state.senders)
  const bySender = kind === 'sender-app' || kind === 'sender-title'
  const match = formMatch(
    kind,
    value,
    senders.find((sender) => sender.app === app)
  )
  const add = (): void => {
    const parsed = targetFromValue(target)
    if (!match || !parsed) {
      return
    }
    addRules([{ match, target: parsed, source: 'manual' }])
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
          className="w-44"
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
          <SelectItem value="sender-app">
            {t('fleet.linkRouting.match.senderApp', 'Sent from app')}
          </SelectItem>
          <SelectItem value="sender-title">
            {t('fleet.linkRouting.match.senderTitle', 'App window has')}
          </SelectItem>
        </SelectContent>
      </Select>
      {bySender ? <SenderSelect value={app} onChange={setApp} /> : null}
      {kind === 'sender-app' ? null : (
        <Input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={
            kind === 'site'
              ? t('fleet.linkRouting.rules.sitePlaceholder', 'linear.app/acme')
              : kind === 'sender-title'
                ? t('fleet.linkRouting.rules.titlePlaceholder', 'Channel or window name')
                : t('fleet.linkRouting.rules.textPlaceholder', 'Text or address')
          }
          aria-label={t('fleet.linkRouting.rules.value', 'Rule text')}
          className="h-8 min-w-40 flex-1"
        />
      )}
      {fixedTarget ? null : (
        <RuleTargetSelect
          value={target}
          onChange={setTarget}
          ariaLabel={t('fleet.linkRouting.rules.sendTo', 'Send to')}
        />
      )}
      <Button type="submit" size="sm" disabled={!match}>
        {t('fleet.linkRouting.rules.add', 'Add rule')}
      </Button>
    </form>
  )
}
