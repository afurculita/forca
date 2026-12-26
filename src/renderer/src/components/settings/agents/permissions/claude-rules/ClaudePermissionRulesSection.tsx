import { useMemo, useState } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import {
  getRepoExecutionHostId,
  getRepoSshConnectionId,
  parseExecutionHostId
} from '../../../../../../../shared/execution-host/execution-host'
import {
  isRepoHidden,
  userManagedRepos
} from '../../../../../../../shared/project/catalog/hidden-projects'
import {
  CLAUDE_PERMISSION_LISTS,
  type ClaudePermissionRulesFile
} from '../../../../../../../shared/claude/permission-rules/claude-permission-rules'
import type { SettingsHostScope } from '../../../../../runtime/hosts/selection/settings-host-scope'
import { SearchableSetting } from '../../../section-layout/SearchableSetting'
import { SettingsGroup } from '../../../section-layout/SettingsGroup'
import { SettingsSegmentedControl } from '../../../form-controls/SettingsFormControls'
import { ClaudePermissionRuleList } from './ClaudePermissionRuleList'
import {
  getClaudePermissionFileStatusMessage,
  getClaudePermissionRefusalMessage,
  getClaudePermissionRulesDescription,
  getClaudePermissionRulesSearchKeywords,
  getClaudePermissionRulesTitle,
  getClaudePermissionScopeNote,
  getClaudePermissionUnsupportedRepoMessage
} from './claude-permission-rules-copy'
import { CLAUDE_PERMISSION_RULES_SECTION_ID } from './claude-permission-rules-search'
import {
  useClaudePermissionRules,
  type ClaudePermissionRulesSource
} from './use-claude-permission-rules'

const USER_CHOICE = 'user'

type ProjectChoice = { value: string; label: string; repo: string; environmentId: string | null }

function useProjectChoices(): ProjectChoice[] {
  const repos = useAppStoreKey('repos')
  return useMemo(
    () =>
      userManagedRepos(repos)
        // An SSH project's files live on the SSH machine, which these settings don't reach.
        .filter((repo) => !isRepoHidden(repo) && !getRepoSshConnectionId(repo))
        .map((repo) => {
          const hostId = getRepoExecutionHostId(repo)
          const host = parseExecutionHostId(hostId)
          return {
            value: `${hostId}|${repo.id}`,
            label: repo.displayName,
            repo: repo.id,
            environmentId: host?.kind === 'runtime' ? host.environmentId : null
          }
        }),
    [repos]
  )
}

export function ClaudePermissionRulesSection({
  hostScope
}: {
  /** Host whose own settings.json "All projects" edits. */
  hostScope: SettingsHostScope
}): React.JSX.Element {
  const t = useTranslate()
  const title = getClaudePermissionRulesTitle(t)
  const projects = useProjectChoices()
  const [choice, setChoice] = useState(USER_CHOICE)
  const [shared, setShared] = useState(true)
  const project = projects.find((entry) => entry.value === choice) ?? null
  const scope = project ? (shared ? 'project' : 'project-local') : 'user'
  const hostEnvironmentId =
    hostScope.target.kind === 'environment' ? hostScope.target.environmentId : null
  const source: ClaudePermissionRulesSource | null = project
    ? { environmentId: project.environmentId, scope, repo: project.repo }
    : hostScope.available
      ? { environmentId: hostEnvironmentId, scope, repo: null }
      : null
  const rules = useClaudePermissionRules(source)
  const file = rules.read?.file ?? null

  return (
    <SettingsGroup
      id={CLAUDE_PERMISSION_RULES_SECTION_ID}
      title={title}
      description={getClaudePermissionRulesDescription(t)}
    >
      <SearchableSetting
        title={title}
        description={getClaudePermissionRulesDescription(t)}
        keywords={getClaudePermissionRulesSearchKeywords(t)}
        className="space-y-4 py-3"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Select value={project ? choice : USER_CHOICE} onValueChange={setChoice}>
            <SelectTrigger
              size="sm"
              className="h-7 w-[220px] text-xs"
              aria-label={t('settings.agents.claudeRules.scopeLabel', 'Where the rules apply')}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={USER_CHOICE}>
                {t('settings.agents.claudeRules.allProjects', 'All projects')}
              </SelectItem>
              {projects.map((entry) => (
                <SelectItem key={entry.value} value={entry.value}>
                  {entry.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {project ? (
            <SettingsSegmentedControl<'shared' | 'local'>
              size="sm"
              ariaLabel={t('settings.agents.claudeRules.projectFileLabel', 'Who the rules are for')}
              value={shared ? 'shared' : 'local'}
              onChange={(next) => setShared(next === 'shared')}
              options={[
                { value: 'shared', label: t('settings.agents.claudeRules.shared', 'Team') },
                { value: 'local', label: t('settings.agents.claudeRules.local', 'Just me') }
              ]}
            />
          ) : null}
        </div>
        <div className="space-y-0.5 text-xs text-muted-foreground">
          <p>{getClaudePermissionScopeNote(scope, t)}</p>
          {file ? <p className="font-mono break-all">{file.path}</p> : null}
        </div>
        <ClaudePermissionRulesBody
          key={`${choice}|${scope}`}
          rules={rules}
          hostAvailable={source !== null}
        />
      </SearchableSetting>
    </SettingsGroup>
  )
}

function ClaudePermissionRulesBody({
  rules,
  hostAvailable
}: {
  rules: ReturnType<typeof useClaudePermissionRules>
  hostAvailable: boolean
}): React.JSX.Element {
  const t = useTranslate()
  if (!hostAvailable) {
    return (
      <p className="text-xs text-muted-foreground">
        {t('settings.agents.claudeRules.hostUnavailable', 'This host is not available.')}
      </p>
    )
  }
  if (rules.error) {
    return <p className="text-xs text-destructive">{rules.error}</p>
  }
  if (rules.loading || !rules.read) {
    return (
      <p className="text-xs text-muted-foreground">
        {t('settings.agents.claudeRules.loading', 'Loading…')}
      </p>
    )
  }
  const { file, managed } = rules.read
  if (!file) {
    return (
      <p className="text-xs text-muted-foreground">
        {getClaudePermissionUnsupportedRepoMessage(t)}
      </p>
    )
  }
  const fileProblem = getClaudePermissionFileStatusMessage(file.status, t)
  return (
    <div className="space-y-4">
      {fileProblem ? <p className="text-xs text-destructive">{fileProblem}</p> : null}
      {CLAUDE_PERMISSION_LISTS.map((list) => (
        <ClaudePermissionRuleList
          key={list}
          list={list}
          rules={file.rules[list]}
          hiddenEntries={file.hiddenEntries[list]}
          disabled={rules.saving}
          lockedReason={
            fileProblem
              ? null
              : file.listProblems[list]
                ? getClaudePermissionRefusalMessage('not-a-list', t)
                : null
          }
          onChange={fileProblem ? undefined : (action, rule) => rules.change(list, action, rule)}
        />
      ))}
      {managed ? <ManagedRules managed={managed} /> : null}
    </div>
  )
}

function ManagedRules({ managed }: { managed: ClaudePermissionRulesFile }): React.JSX.Element {
  const t = useTranslate()
  const problem = getClaudePermissionFileStatusMessage(managed.status, t)
  const lists = CLAUDE_PERMISSION_LISTS.filter((list) => managed.rules[list].length > 0)
  return (
    <div className="space-y-3 border-t border-border pt-3">
      <div className="space-y-0.5">
        <h4 className="text-xs font-semibold">
          {t('settings.agents.claudeRules.managedTitle', 'Set by your admin')}
        </h4>
        <p className="text-xs text-muted-foreground">
          {t(
            'settings.agents.claudeRules.managedDescription',
            'These rules come from the managed settings on this machine. They override all other rules and can’t be changed here.'
          )}
        </p>
        <p className="font-mono text-xs break-all text-muted-foreground">{managed.path}</p>
      </div>
      {problem ? <p className="text-xs text-destructive">{problem}</p> : null}
      {!problem && lists.length === 0 ? (
        <p className="text-xs text-muted-foreground italic">
          {t('settings.agents.claudeRules.managedEmpty', 'No managed permission rules.')}
        </p>
      ) : null}
      {lists.map((list) => (
        <ClaudePermissionRuleList key={list} list={list} rules={managed.rules[list]} />
      ))}
    </div>
  )
}
