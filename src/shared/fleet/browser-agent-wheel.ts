// Forca fork: a person can take the wheel of a page an agent drives (fleet/plans/agent-driven-tabs.md).

export const FLEET_AGENT_WHEEL_CHANNELS = {
  /** Renderer → main: the person holds this page, or gives it back. */
  set: 'fleet:agentWheel:set'
} as const

export type FleetAgentWheelApi = {
  set: (browserPageId: string, held: boolean) => Promise<void>
}

/** What the agent reads when it acts on a page the person took over. */
export const AGENT_WHEEL_HELD_MESSAGE =
  'The person took over this browser page and is using it now. Do not retry on this page. ' +
  'Tell them what you still need to do here and wait until they give it back.'
