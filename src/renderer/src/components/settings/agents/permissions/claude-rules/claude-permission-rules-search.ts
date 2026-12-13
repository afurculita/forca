import type { SettingsSearchEntry } from '../../../search/settings-search'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import {
  getClaudePermissionRulesDescription,
  getClaudePermissionRulesSearchKeywords,
  getClaudePermissionRulesTitle
} from './claude-permission-rules-copy'

export const CLAUDE_PERMISSION_RULES_SECTION_ID = 'agents-claude-permission-rules'

export const getClaudePermissionRulesSearchEntry = createLocalizedCatalog(
  (): SettingsSearchEntry => ({
    targetSectionId: CLAUDE_PERMISSION_RULES_SECTION_ID,
    title: getClaudePermissionRulesTitle(),
    description: getClaudePermissionRulesDescription(),
    keywords: getClaudePermissionRulesSearchKeywords()
  })
)
