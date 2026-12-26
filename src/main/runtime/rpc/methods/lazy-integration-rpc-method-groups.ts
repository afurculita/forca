import { prefixRpcMethodGroup, type LazyRpcMethodGroup } from '../lazy-rpc-method-group'
import { loadBotSubsystems } from '../../construction/bot-subsystems-slot'
import { loadOrchestrationDbClass } from '../../orchestration/db/orchestration-db-class'

// The sidebar reads these inventories before any bot, connector or webhook is used.
const inventory = prefixRpcMethodGroup(
  ['bots.groups.', 'bots.access.'],
  async () => {
    const [bots, groups, access, sessions] = await Promise.all([
      import('./bots/roster/bots-list'),
      import('./bots/groups/bot-groups'),
      import('./bots/access/bots-access'),
      import('./mcp-servers/mcp-stale-sessions')
    ])
    return [
      bots.BOT_LIST_METHOD,
      ...groups.BOT_GROUP_METHODS,
      ...access.BOT_ACCESS_METHODS,
      sessions.MCP_STALE_SESSIONS_METHOD
    ]
  },
  { exactNames: ['bots.list', 'mcpServers.sessions.stale'] }
)

export const LAZY_BOT_RPC_METHOD_GROUPS = [
  inventory,
  prefixRpcMethodGroup(
    ['bots.', 'botShare.', 'sharedBots.', 'mcpServers.', 'webhooks.'],
    async () => {
      // Bot writes may create the orchestration DB synchronously; connector hosts install with bot subsystems.
      const [{ BOT_RPC_METHODS }] = await Promise.all([
        import('./bot-rpc-methods'),
        loadBotSubsystems(),
        loadOrchestrationDbClass()
      ])
      return BOT_RPC_METHODS.filter((method) => !inventory.matches(method.name))
    },
    { exactNames: ['worktree.releaseBotHome'] }
  )
] as const satisfies readonly LazyRpcMethodGroup[]

export const LAZY_INTEGRATION_RPC_METHOD_GROUPS = [
  prefixRpcMethodGroup(['connector.'], async () => {
    const [{ CONNECTOR_METHODS }, { CONNECTOR_SLACK_MIRROR_METHODS }] = await Promise.all([
      import('./connectors/connector'),
      import('./connectors/connector-slack-mirror'),
      loadBotSubsystems(),
      loadOrchestrationDbClass()
    ])
    return [...CONNECTOR_METHODS, ...CONNECTOR_SLACK_MIRROR_METHODS]
  }),
  prefixRpcMethodGroup(['google.'], async () => {
    const [
      { GOOGLE_METHODS },
      { GOOGLE_READ_METHODS },
      { GOOGLE_FILES_METHODS },
      { GOOGLE_WRITE_METHODS }
    ] = await Promise.all([
      import('./google/google'),
      import('./google/google-read'),
      import('./google/google-files'),
      import('./google/google-write')
    ])
    return [
      ...GOOGLE_METHODS,
      ...GOOGLE_READ_METHODS,
      ...GOOGLE_FILES_METHODS,
      ...GOOGLE_WRITE_METHODS
    ]
  }),
  prefixRpcMethodGroup(
    ['emulator.'],
    async () => (await import('./emulator/emulator')).EMULATOR_METHODS
  ),
  prefixRpcMethodGroup(['speech.'], async () => (await import('./speech/speech')).SPEECH_METHODS),
  prefixRpcMethodGroup(
    ['gitlab.'],
    async () => (await import('./source-control/gitlab/gitlab')).GITLAB_METHODS
  ),
  prefixRpcMethodGroup(
    ['bitbucket.'],
    async () => (await import('./source-control/bitbucket/bitbucket')).BITBUCKET_METHODS
  ),
  prefixRpcMethodGroup(
    ['hostedReview.'],
    async () => (await import('./source-control/reviews/hosted-review')).HOSTED_REVIEW_METHODS
  ),
  prefixRpcMethodGroup(['linear.'], async () => {
    const [{ LINEAR_METHODS }, { LINEAR_AGENT_ACCESS_METHODS }] = await Promise.all([
      import('./integrations/linear/linear'),
      import('./integrations/linear/linear-agent-access')
    ])
    return [...LINEAR_METHODS, ...LINEAR_AGENT_ACCESS_METHODS]
  }),
  prefixRpcMethodGroup(
    ['jira.'],
    async () => (await import('./integrations/jira/jira')).JIRA_METHODS
  ),
  // Forca fork: Asana, Local and Custom task trackers.
  prefixRpcMethodGroup(
    ['fleetTrackers.'],
    async () => (await import('./fleet/fleet-trackers')).FLEET_TRACKER_METHODS
  ),
  // Forca fork: one set of rules for every agent.
  prefixRpcMethodGroup(
    ['agentRules.'],
    async () => (await import('./fleet/fleet-agent-rules')).FLEET_AGENT_RULES_METHODS
  ),
  // Forca fork: calls and their transcripts (fleet/plans/calls.md).
  prefixRpcMethodGroup(
    ['fleetCalls.'],
    async () => (await import('./fleet/fleet-calls')).FLEET_CALLS_METHODS
  ),
  // Forca fork: the right-sidebar GitHub tab (fleet/plans/github-sidebar.md).
  prefixRpcMethodGroup(
    ['fleetGitHub.'],
    async () => (await import('./fleet/fleet-github')).FLEET_GITHUB_METHODS
  ),
  // Forca fork: `orca keybindings reload`.
  prefixRpcMethodGroup(
    ['fleetKeybindings.'],
    async () => (await import('./fleet/fleet-keybindings')).FLEET_KEYBINDING_METHODS
  ),
  // Forca fork: session recap (what a chat did, at a glance).
  prefixRpcMethodGroup(
    ['fleetSessionRecap.'],
    async () => (await import('./fleet/fleet-session-recap')).FLEET_SESSION_RECAP_METHODS
  ),
  // Forca fork: pause and resume a chat.
  prefixRpcMethodGroup(
    ['fleetSessionPause.'],
    async () => (await import('./fleet/fleet-session-pause')).FLEET_SESSION_PAUSE_METHODS
  ),
  // Forca fork: "Find icons" for projects.
  prefixRpcMethodGroup(
    ['fleetIcons.'],
    async () => (await import('./fleet/fleet-icons')).FLEET_ICONS_METHODS
  ),
  // Forca fork: Haiku summaries on the chat's subagent cards.
  prefixRpcMethodGroup(
    ['fleetSubagentSummary.'],
    async () => (await import('./fleet/fleet-subagent-summary')).FLEET_SUBAGENT_SUMMARY_METHODS
  ),
  // Forca fork: next-step buttons under a chat's last reply.
  prefixRpcMethodGroup(
    ['fleetNextSteps.'],
    async () => (await import('./fleet/fleet-next-steps')).FLEET_NEXT_STEPS_METHODS
  ),
  // Forca fork: merge a chat worktree into its parent.
  prefixRpcMethodGroup(
    ['fleetWorktreeMerge.'],
    async () => (await import('./fleet/fleet-worktree-merge')).FLEET_WORKTREE_MERGE_METHODS
  ),
  // Forca fork: short AI names for the sidebar's tabs.
  prefixRpcMethodGroup(
    ['fleetTabTitles.'],
    async () => (await import('./fleet/fleet-tab-titles')).FLEET_TAB_TITLES_METHODS
  ),
  // Forca fork: quick answers in the floating tab chat.
  prefixRpcMethodGroup(
    ['fleetTabChat.'],
    async () => (await import('./fleet/fleet-tab-chat')).FLEET_TAB_CHAT_METHODS
  ),
  // Forca fork: the reading view's layout plan.
  prefixRpcMethodGroup(
    ['fleetReading.'],
    async () => (await import('./fleet/fleet-reading')).FLEET_READING_METHODS
  ),
  // Forca fork: the video panel's AI summary.
  prefixRpcMethodGroup(
    ['fleetVideo.'],
    async () => (await import('./fleet/fleet-video')).FLEET_VIDEO_METHODS
  ),
  // Forca fork: asking Haiku where an unsure link belongs (link routing step 7).
  prefixRpcMethodGroup(
    ['fleetLinkRouting.'],
    async () => (await import('./fleet/fleet-link-routing')).FLEET_LINK_ROUTING_METHODS
  ),
  // Forca fork: shared terminals that agents may only read.
  prefixRpcMethodGroup(
    ['fleetSharedTabs.'],
    async () => (await import('./fleet/fleet-shared-tabs')).FLEET_SHARED_TABS_METHODS
  ),
  // Forca fork: live output on the chat's background command cards.
  prefixRpcMethodGroup(
    ['fleetCommandOutput.'],
    async () => (await import('./fleet/fleet-command-output')).FLEET_COMMAND_OUTPUT_METHODS
  ),
  prefixRpcMethodGroup(
    ['computer.'],
    async () => (await import('./computer/computer')).COMPUTER_METHODS
  ),
  prefixRpcMethodGroup(['automation.', 'runtime.automaticWork.'], async () => {
    const [{ AUTOMATION_METHODS }, { AUTOMATIC_WORK_METHODS }] = await Promise.all([
      import('./automations/automations'),
      import('./automations/automatic-work')
    ])
    return [...AUTOMATION_METHODS, ...AUTOMATIC_WORK_METHODS]
  }),
  prefixRpcMethodGroup(
    ['artifacts.'],
    async () => (await import('./artifacts/artifacts')).ARTIFACT_METHODS
  ),
  prefixRpcMethodGroup(['skills.'], async () => (await import('./skills/skills')).SKILL_METHODS),
  prefixRpcMethodGroup(
    ['linkPreview.'],
    async () => (await import('./link-preview/link-preview')).LINK_PREVIEW_METHODS
  ),
  prefixRpcMethodGroup(
    ['diagnostics.'],
    async () => (await import('./host-management/diagnostics')).DIAGNOSTICS_METHODS
  ),
  prefixRpcMethodGroup(
    ['managedServer.'],
    async () => (await import('./host-management/managed-server')).MANAGED_SERVER_METHODS
  )
] as const satisfies readonly LazyRpcMethodGroup[]
