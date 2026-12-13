// Forca fork: the three lists of one scope's agent rules, with Import from Claude.
import { useState } from 'react'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { ClaudePermissionRuleList } from '@/components/settings/agents/permissions/claude-rules/ClaudePermissionRuleList'
import {
  AGENT_RULE_LISTS,
  type AgentRuleList,
  type AgentRuleLists
} from '../../../../shared/fleet/agent-rules/agent-rules-types'

type AgentRulesBodyProps = {
  rules: AgentRuleLists
  saving: boolean
  onChange: (list: AgentRuleList, action: 'add' | 'remove', rule: string) => Promise<string | null>
  onImport: () => Promise<string>
}

export function AgentRulesBody({
  rules,
  saving,
  onChange,
  onImport
}: AgentRulesBodyProps): React.JSX.Element {
  const t = useTranslate()
  const [imported, setImported] = useState<string | null>(null)
  const descriptions: Record<AgentRuleList, string> = {
    allow: t('fleet.agentRules.allowDescription', 'Agents use these without asking.'),
    ask: t(
      'fleet.agentRules.askDescription',
      'Agents ask you first, even if an allow rule matches. Full access skips this.'
    ),
    deny: t('fleet.agentRules.denyDescription', 'Agents never use these, even in Full access.')
  }
  return (
    <div className="space-y-4">
      {AGENT_RULE_LISTS.map((list) => (
        <ClaudePermissionRuleList
          key={list}
          list={list}
          rules={rules[list]}
          description={descriptions[list]}
          disabled={saving}
          onChange={(action, rule) => onChange(list, action, rule)}
        />
      ))}
      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <Button
          type="button"
          variant="outline"
          size="xs"
          disabled={saving}
          onClick={() => void onImport().then(setImported)}
        >
          <Download />
          {t('fleet.agentRules.import', 'Import from Claude')}
        </Button>
        <p className="text-xs text-muted-foreground">
          {imported ??
            t(
              'fleet.agentRules.importHint',
              "Copies the rules in Claude's settings files here. Claude's files stay as they are."
            )}
        </p>
      </div>
    </div>
  )
}
