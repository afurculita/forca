// Forca fork: Settings > Agents > "Rules for all agents" (fleet/plans/agent-rules-sandbox.md).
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
import type { SettingsHostScope } from '@/components/settings/host-scope/settings-host-scope'
import { SearchableSetting } from '@/components/settings/section-layout/SearchableSetting'
import { SettingsGroup } from '@/components/settings/section-layout/SettingsGroup'
import {
  getRepoExecutionHostId,
  getRepoSshConnectionId,
  parseExecutionHostId
} from '../../../../shared/execution-host/execution-host'
import { isRepoHidden, userManagedRepos } from '../../../../shared/project/catalog/hidden-projects'
import { AgentRulesBody } from './AgentRulesBody'
import { AgentSandboxSetting } from './AgentSandboxSetting'
import {
  AGENT_RULES_SECTION_ID,
  getAgentRulesDescription,
  getAgentRulesTitle
} from './agent-rules-search'
import { useAgentRules, type AgentRulesSource } from './use-agent-rules'

const ALL_CHOICE = 'all'

type ProjectChoice = { value: string; label: string; repo: string; environmentId: string | null }

function useProjectChoices(): ProjectChoice[] {
  const repos = useAppStoreKey('repos')
  return useMemo(
    () =>
      userManagedRepos(repos)
        // An SSH project's agents run on the SSH machine, which keeps its own rules.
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

export function AgentRulesSection({
  hostScope
}: {
  /** Host whose agents "All projects" rules apply to. */
  hostScope: SettingsHostScope
}): React.JSX.Element {
  const t = useTranslate()
  const projects = useProjectChoices()
  const [choice, setChoice] = useState(ALL_CHOICE)
  const project = projects.find((entry) => entry.value === choice) ?? null
  const hostEnvironmentId =
    hostScope.target.kind === 'environment' ? hostScope.target.environmentId : null
  const source: AgentRulesSource | null = project
    ? { environmentId: project.environmentId, repo: project.repo }
    : hostScope.available
      ? { environmentId: hostEnvironmentId, repo: null }
      : null
  const rules = useAgentRules(source)

  return (
    <SettingsGroup
      id={AGENT_RULES_SECTION_ID}
      title={getAgentRulesTitle()}
      description={getAgentRulesDescription()}
    >
      <SearchableSetting
        title={getAgentRulesTitle()}
        description={getAgentRulesDescription()}
        className="space-y-4 py-3"
      >
        <Select value={project ? choice : ALL_CHOICE} onValueChange={setChoice}>
          <SelectTrigger
            size="sm"
            className="w-[220px]"
            aria-label={t('fleet.agentRules.scopeLabel', 'Where the rules apply')}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_CHOICE}>
              {t('fleet.agentRules.allProjects', 'All projects')}
            </SelectItem>
            {projects.map((entry) => (
              <SelectItem key={entry.value} value={entry.value}>
                {entry.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="space-y-0.5 text-xs text-muted-foreground">
          <p>
            {project
              ? t(
                  'fleet.agentRules.projectNote',
                  'For this project and all its worktrees. Forca keeps them; they are not in the repo.'
                )
              : t('fleet.agentRules.allNote', 'For every project on this host.')}
          </p>
          <p>
            {t(
              'fleet.agentRules.coverageNote',
              'Deny rules hold in Full access too. Other terminal agents only report what they do, so they don’t follow these rules. Codex in Full access follows only shell deny rules for all projects.'
            )}
          </p>
        </div>
        {source === null ? (
          <p className="text-xs text-muted-foreground">
            {t('fleet.agentRules.hostUnavailable', 'This host is not available.')}
          </p>
        ) : rules.error ? (
          <p className="text-xs text-destructive">{rules.error}</p>
        ) : rules.loading ? (
          <p className="text-xs text-muted-foreground">
            {t('fleet.agentRules.loading', 'Loading…')}
          </p>
        ) : rules.rules ? (
          <AgentRulesBody
            key={choice}
            rules={rules.rules}
            saving={rules.saving}
            onChange={rules.change}
            onImport={rules.importClaude}
          />
        ) : (
          <p className="text-xs text-muted-foreground">
            {t(
              'fleet.agentRules.unsupportedRepo',
              "This project's agents run on another machine, which keeps its own rules."
            )}
          </p>
        )}
      </SearchableSetting>
      {hostScope.available ? (
        <AgentSandboxSetting environmentId={hostEnvironmentId} sitesSource={source} />
      ) : null}
    </SettingsGroup>
  )
}
