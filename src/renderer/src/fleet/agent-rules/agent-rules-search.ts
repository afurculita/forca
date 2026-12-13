// Forca fork: Settings search entry for "Rules for all agents".
import type { SettingsSearchEntry } from '@/components/settings/search/settings-search'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import { translate } from '@/i18n/i18n'

export const AGENT_RULES_SECTION_ID = 'agents-fleet-agent-rules'

export const getAgentRulesTitle = (): string =>
  translate('fleet.agentRules.title', 'Rules for all agents')

export const getAgentRulesDescription = (): string =>
  translate(
    'fleet.agentRules.description',
    'Allow, ask or block tool calls for every agent: Claude, Codex, Gemini and the other chat agents, and Claude Code in a terminal.'
  )

export const getAgentRulesSearchEntry = createLocalizedCatalog((): SettingsSearchEntry => ({
  targetSectionId: AGENT_RULES_SECTION_ID,
  title: getAgentRulesTitle(),
  description: getAgentRulesDescription(),
  keywords: [
    translate('fleet.agentRules.keywordPermissions', 'permissions'),
    translate('fleet.agentRules.keywordAllow', 'allow'),
    translate('fleet.agentRules.keywordDeny', 'deny'),
    translate('fleet.agentRules.keywordBlock', 'block'),
    translate('fleet.agentRules.keywordAgents', 'Codex Gemini OpenCode')
  ]
}))
