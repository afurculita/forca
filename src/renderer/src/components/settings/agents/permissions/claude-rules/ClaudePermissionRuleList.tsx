import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import {
  normalizeClaudePermissionRule,
  validateClaudePermissionRule,
  type ClaudePermissionList
} from '../../../../../../../shared/claude/permission-rules/claude-permission-rules'
import {
  getClaudePermissionListDescription,
  getClaudePermissionListTitle,
  getClaudePermissionRuleProblemMessage
} from './claude-permission-rules-copy'

type ClaudePermissionRuleListProps = {
  list: ClaudePermissionList
  rules: readonly string[]
  /** Absent for read-only lists (managed settings). */
  onChange?: (action: 'add' | 'remove', rule: string) => Promise<string | null>
  /** Shown instead of the add field when the list can't be changed. */
  lockedReason?: string | null
  disabled?: boolean
  /** Entries in the file that are not text: kept, but not shown. */
  hiddenEntries?: number
  /** Replaces the list's Claude-worded description (Forca's rules for every agent). */
  description?: string
}

export function ClaudePermissionRuleList({
  list,
  rules,
  onChange,
  lockedReason,
  disabled = false,
  hiddenEntries = 0,
  description
}: ClaudePermissionRuleListProps): React.JSX.Element {
  const t = useTranslate()
  const [draft, setDraft] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const title = getClaudePermissionListTitle(list, t)
  const editable = Boolean(onChange) && !lockedReason

  const add = (): void => {
    const rule = normalizeClaudePermissionRule(draft)
    const problem = validateClaudePermissionRule(rule)
    if (problem) {
      setMessage(getClaudePermissionRuleProblemMessage(problem, t))
      return
    }
    if (rules.includes(rule)) {
      setMessage(getClaudePermissionRuleProblemMessage('duplicate', t))
      return
    }
    void onChange?.('add', rule).then((refusal) => {
      setMessage(refusal)
      if (refusal === null) {
        setDraft('')
      }
    })
  }

  const remove = (rule: string): void => {
    void onChange?.('remove', rule).then(setMessage)
  }

  return (
    <div className="space-y-1.5" data-claude-permission-list={list}>
      <div className="flex items-baseline gap-2">
        <h4 className="text-xs font-semibold">{title}</h4>
        <p className="text-xs text-muted-foreground">
          {description ?? getClaudePermissionListDescription(list, t)}
        </p>
      </div>
      {rules.length === 0 ? (
        <p className="text-xs text-muted-foreground italic">
          {t('settings.agents.claudeRules.emptyList', 'No rules yet.')}
        </p>
      ) : (
        <ul className="flex flex-wrap gap-1.5">
          {rules.map((rule) => (
            <li
              key={rule}
              className="inline-flex max-w-full items-center gap-1 rounded-md border border-border bg-muted/40 py-0.5 pr-0.5 pl-2 font-mono text-xs"
            >
              <span className="truncate" title={rule}>
                {rule}
              </span>
              {editable ? (
                <Button
                  type="button"
                  variant="ghost-muted"
                  size="icon-xs"
                  disabled={disabled}
                  aria-label={t('settings.agents.claudeRules.removeRule', 'Remove {{rule}}', {
                    rule
                  })}
                  onClick={() => remove(rule)}
                >
                  <X />
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {hiddenEntries > 0 ? (
        <p className="text-xs text-muted-foreground">
          {t(
            'settings.agents.claudeRules.hiddenEntries',
            'This list also has {{count}} entries that are not text. They are kept as they are.',
            { count: hiddenEntries }
          )}
        </p>
      ) : null}
      {lockedReason ? <p className="text-xs text-muted-foreground">{lockedReason}</p> : null}
      {editable ? (
        <form
          className="flex items-center gap-1.5"
          onSubmit={(event) => {
            event.preventDefault()
            add()
          }}
        >
          <Input
            variant="code"
            className="h-7"
            value={draft}
            disabled={disabled}
            placeholder={t('settings.agents.claudeRules.addPlaceholder', 'Bash(npm test:*)')}
            aria-label={t('settings.agents.claudeRules.addLabel', 'New {{list}} rule', {
              list: title
            })}
            onChange={(event) => {
              setDraft(event.target.value)
              setMessage(null)
            }}
          />
          <Button type="submit" variant="outline" size="xs" disabled={disabled || !draft.trim()}>
            <Plus />
            {t('settings.agents.claudeRules.add', 'Add')}
          </Button>
        </form>
      ) : null}
      {message ? (
        <p role="alert" className="text-xs text-destructive">
          {message}
        </p>
      ) : null}
    </div>
  )
}
