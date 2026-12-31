// Forca fork: background commands for the command cards' fixture and tests.
import type { AgentChildWorkView } from '../../../../shared/agent-status/child-work/agent-status-child-work-view'
import type { StructuredSessionBackgroundTasksView } from '../../../../shared/agent-session/view/structured-session-background-tasks-view'

export function commandChild(
  fields: Partial<AgentChildWorkView> & { id: string; providerId: string }
): AgentChildWorkView {
  return {
    kind: 'command',
    state: 'working',
    membership: 'live',
    firstObservedAt: Date.now() - 60_000,
    observedAt: Date.now(),
    stoppable: true,
    invocation: { invocationId: `${fields.id}-run`, generation: 1 },
    ...fields
  }
}

export function commandBackground(
  children: AgentChildWorkView[],
  extra: Partial<StructuredSessionBackgroundTasksView> = {}
): StructuredSessionBackgroundTasksView {
  return {
    show: children.length > 0,
    isMonitoring: false,
    holdsWork: children.length > 0,
    tasks: [],
    settledTasks: [],
    children,
    supportsStop: true,
    offersStopAll: false,
    incomplete: false,
    ...extra
  }
}
