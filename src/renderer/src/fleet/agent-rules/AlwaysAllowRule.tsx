// Forca fork: "Always allow" on every agent's approval card. It saves a Forca allow rule for this
// project (fleet/plans/agent-rules-sandbox.md), then allows this one call. The rule is suggested
// from the request and can be edited first. Only the person sees it: agents answering for a
// worker can't save rules (agentRules.change refuses them).
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { runtimeTargetForOwnerEnvironment } from '@/runtime/rpc/targets/runtime-client-target'
import { extractIpcErrorMessage } from '@/runtime/errors/ipc-error'
import type { ChatApproval } from '../../../../shared/native-chat/input/native-chat-interactive-prompt'
import { getRepoIdFromWorktreeId } from '../../../../shared/worktree/id'
import {
  normalizeClaudePermissionRule,
  validateClaudePermissionRule
} from '../../../../shared/claude/permission-rules/claude-permission-rules'
import { suggestAgentRule } from '../../../../shared/fleet/agent-rules/agent-rules-suggest'
import type { AgentRuleChangeResult } from '../../../../shared/fleet/agent-rules/agent-rules-types'
import { agentRuleRefusalMessage } from './use-agent-rules'

type AlwaysAllowRuleProps = {
  approval: ChatApproval
  /** The chat's worktree; its project gets the rule. */
  worktreeId?: string
  /** The host the agent runs on; null for this app. */
  environmentId?: string | null
  disabled: boolean
  /** Answers the card with its one-time allow. */
  onChoose: (option: string) => void
}

/** The card's one-time allow, unless the agent itself offers to save a rule (Claude's own). */
function allowOnceOption(approval: ChatApproval): string | null {
  const savesOwn = approval.options.some(
    (option) => option.intent === 'allow_always' && option.hint
  )
  const once = approval.options.find((option) => option.intent === 'allow_once')
  return savesOwn || !once ? null : once.send
}

export function AlwaysAllowRule({
  approval,
  worktreeId,
  environmentId = null,
  disabled,
  onChoose
}: AlwaysAllowRuleProps): React.JSX.Element | null {
  const t = useTranslate()
  const [rule, setRule] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const allowOnce = allowOnceOption(approval)
  if (!allowOnce || !worktreeId) {
    return null
  }
  if (rule === null) {
    return (
      <div className="flex justify-end px-3 pb-2">
        <Button
          type="button"
          variant="ghost-muted"
          size="xs"
          disabled={disabled}
          onClick={() => setRule(suggestAgentRule(approval) ?? '')}
        >
          {t('fleet.agentRules.alwaysAllow', 'Always allow…')}
        </Button>
      </div>
    )
  }
  const save = (): void => {
    const value = normalizeClaudePermissionRule(rule)
    if (validateClaudePermissionRule(value) !== null) {
      setMessage(agentRuleRefusalMessage('invalid-rule'))
      return
    }
    setSaving(true)
    void callRuntimeRpc<AgentRuleChangeResult>(
      runtimeTargetForOwnerEnvironment(environmentId),
      'agentRules.change',
      {
        scope: 'project',
        repo: getRepoIdFromWorktreeId(worktreeId),
        list: 'allow',
        action: 'add',
        rule: value
      },
      { timeoutMs: 15_000 }
    )
      .then(
        (result) => {
          // A rule already saved still allows this call.
          if (result.ok || result.reason === 'duplicate') {
            onChoose(allowOnce)
            return
          }
          setMessage(agentRuleRefusalMessage(result.reason))
        },
        (error: unknown) =>
          setMessage(
            extractIpcErrorMessage(
              error,
              t('fleet.agentRules.saveFailed', 'Could not save the rule.')
            )
          )
      )
      .finally(() => setSaving(false))
  }
  return (
    <form
      className="space-y-1.5 px-3 pb-2"
      onSubmit={(event) => {
        event.preventDefault()
        save()
      }}
    >
      <p className="text-xs text-muted-foreground">
        {t(
          'fleet.agentRules.alwaysAllowNote',
          'Saves an allow rule for this project, for every agent. Change it in Settings > Agents.'
        )}
      </p>
      <div className="flex items-center gap-1.5">
        <Input
          variant="code"
          className="h-7"
          value={rule}
          autoFocus
          disabled={saving || disabled}
          placeholder={t('fleet.agentRules.addPlaceholder', 'Bash(npm test:*)')}
          aria-label={t('fleet.agentRules.alwaysAllowLabel', 'Rule to save')}
          onChange={(event) => {
            setRule(event.target.value)
            setMessage(null)
          }}
        />
        <Button type="submit" size="xs" disabled={saving || disabled || !rule.trim()}>
          {t('fleet.agentRules.alwaysAllowSave', 'Save and allow')}
        </Button>
        <Button
          type="button"
          variant="ghost-muted"
          size="xs"
          disabled={saving}
          onClick={() => {
            setRule(null)
            setMessage(null)
          }}
        >
          {t('fleet.agentRules.cancel', 'Cancel')}
        </Button>
      </div>
      {message ? (
        <p role="alert" className="text-xs text-destructive">
          {message}
        </p>
      ) : null}
    </form>
  )
}
