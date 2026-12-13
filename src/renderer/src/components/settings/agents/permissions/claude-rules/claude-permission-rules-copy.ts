import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import type {
  ClaudePermissionChangeRefusal,
  ClaudePermissionFileStatus,
  ClaudePermissionList,
  ClaudePermissionRuleProblem,
  ClaudePermissionScope
} from '../../../../../../../shared/claude/permission-rules/claude-permission-rules'
import { searchKeywords } from '../../../search/settings-search-keywords'

export function getClaudePermissionRulesTitle(t: Translate = translate): string {
  return t('settings.agents.claudeRules.title', 'Claude permission rules')
}

export function getClaudePermissionRulesDescription(t: Translate = translate): string {
  return t(
    'settings.agents.claudeRules.description',
    'Tools Claude may use without asking, must ask about, or may never use.'
  )
}

export function getClaudePermissionRulesSearchKeywords(t?: Translate): string[] {
  return searchKeywords(
    [
      { key: 'settings.agents.claudeRules.search.claude', fallback: 'claude' },
      { key: 'auto.components.settings.agents.search.permission', fallback: 'permission' },
      { key: 'auto.components.settings.agents.search.permissions', fallback: 'permissions' },
      { key: 'settings.agents.claudeRules.search.rules', fallback: 'rules' },
      { key: 'settings.agents.claudeRules.search.allow', fallback: 'allow' },
      { key: 'settings.agents.claudeRules.search.ask', fallback: 'ask' },
      { key: 'settings.agents.claudeRules.search.deny', fallback: 'deny' },
      { key: 'settings.agents.claudeRules.search.allowlist', fallback: 'allowlist' },
      {
        key: 'settings.agents.claudeRules.search.settingsJson',
        fallback: 'settings.json',
        englishOnly: true
      }
    ],
    t
  )
}

export function getClaudePermissionListTitle(
  list: ClaudePermissionList,
  t: Translate = translate
): string {
  if (list === 'allow') {
    return t('settings.agents.claudeRules.allowTitle', 'Allow')
  }
  if (list === 'ask') {
    return t('settings.agents.claudeRules.askTitle', 'Ask')
  }
  return t('settings.agents.claudeRules.denyTitle', 'Deny')
}

export function getClaudePermissionListDescription(
  list: ClaudePermissionList,
  t: Translate = translate
): string {
  if (list === 'allow') {
    return t('settings.agents.claudeRules.allowDescription', 'Claude uses these without asking.')
  }
  if (list === 'ask') {
    return t('settings.agents.claudeRules.askDescription', 'Claude asks you first.')
  }
  return t('settings.agents.claudeRules.denyDescription', 'Claude never uses these.')
}

export function getClaudePermissionScopeNote(
  scope: ClaudePermissionScope,
  t: Translate = translate
): string {
  if (scope === 'user') {
    return t(
      'settings.agents.claudeRules.userScopeNote',
      'Applies to new Claude chats in all projects, for every Claude account.'
    )
  }
  if (scope === 'project') {
    return t(
      'settings.agents.claudeRules.projectScopeNote',
      'Saved in the project and shared with your team through git.'
    )
  }
  return t(
    'settings.agents.claudeRules.localScopeNote',
    'Saved in the project for you only. Do not commit this file.'
  )
}

export function getClaudePermissionFileStatusMessage(
  status: ClaudePermissionFileStatus,
  t: Translate = translate
): string | null {
  if (status === 'invalid-json') {
    return t(
      'settings.agents.claudeRules.invalidJson',
      'This file is not valid JSON. Fix it in an editor before changing rules here.'
    )
  }
  if (status === 'invalid-permissions') {
    return t(
      'settings.agents.claudeRules.invalidPermissions',
      'The "permissions" value in this file is not an object. Fix it in an editor first.'
    )
  }
  if (status === 'unreadable') {
    return t('settings.agents.claudeRules.unreadable', 'Orca could not read this file.')
  }
  return null
}

export function getClaudePermissionRuleProblemMessage(
  problem: ClaudePermissionRuleProblem | 'duplicate',
  t: Translate = translate
): string {
  if (problem === 'empty') {
    return t('settings.agents.claudeRules.ruleEmpty', 'Enter a rule.')
  }
  if (problem === 'duplicate') {
    return t('settings.agents.claudeRules.ruleDuplicate', 'This rule is already in the list.')
  }
  return t(
    'settings.agents.claudeRules.ruleMalformed',
    'Use a tool name, like Bash, or a tool with a pattern, like Bash(npm test:*).'
  )
}

export function getClaudePermissionRefusalMessage(
  reason: ClaudePermissionChangeRefusal,
  t: Translate = translate
): string {
  switch (reason) {
    case 'invalid-rule':
      return getClaudePermissionRuleProblemMessage('malformed', t)
    case 'duplicate':
      return getClaudePermissionRuleProblemMessage('duplicate', t)
    case 'not-found':
      return t('settings.agents.claudeRules.notFound', 'That rule was already removed.')
    case 'invalid-json':
    case 'invalid-permissions':
    case 'unreadable':
      return getClaudePermissionFileStatusMessage(reason, t) ?? ''
    case 'not-a-list':
      return t(
        'settings.agents.claudeRules.notAList',
        'This list in the file is not an array. Fix it in an editor first.'
      )
    case 'conflict':
      return t(
        'settings.agents.claudeRules.conflict',
        'The file kept changing while saving. Try again.'
      )
    case 'unsupported-repo':
      return getClaudePermissionUnsupportedRepoMessage(t)
  }
}

export function getClaudePermissionUnsupportedRepoMessage(t: Translate = translate): string {
  return t(
    'settings.agents.claudeRules.unsupportedRepo',
    'Rules for SSH projects can’t be edited here yet.'
  )
}
