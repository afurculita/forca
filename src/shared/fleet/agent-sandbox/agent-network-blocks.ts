// Forca fork: a site the website filter blocked, as a chat line
// (fleet/plans/agent-rules-sandbox.md, phase 2, step 5). Pure.

/** The status row presentation the chat draws with "Allow this site". */
export const AGENT_NETWORK_BLOCK_PRESENTATION = 'fleet-sandbox-network-block'

export type AgentNetworkBlockReason = 'not-allowed' | 'denied-by-rule' | 'local-address'

export type AgentNetworkBlock = {
  sessionId: string
  host: string
  reason: AgentNetworkBlockReason
  at: number
}

const HOST = /^[a-z0-9.:-]{1,253}$/
const REASONS: readonly string[] = ['not-allowed', 'denied-by-rule', 'local-address']

/** A block event file's content, or null when it isn't one. */
export function parseAgentNetworkBlock(text: string): AgentNetworkBlock | null {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return null
  }
  if (typeof value !== 'object' || value === null) {
    return null
  }
  const fields = new Map<string, unknown>(Object.entries(value))
  const sessionId = fields.get('sessionId')
  const host = fields.get('host')
  const reason = fields.get('reason')
  const at = fields.get('at')
  if (
    typeof sessionId !== 'string' ||
    !/^[A-Za-z0-9_-]{1,80}$/.test(sessionId) ||
    typeof host !== 'string' ||
    !HOST.test(host) ||
    typeof reason !== 'string' ||
    !REASONS.includes(reason) ||
    typeof at !== 'number'
  ) {
    return null
  }
  return {
    sessionId,
    host,
    reason: reason === 'denied-by-rule' || reason === 'local-address' ? reason : 'not-allowed',
    at
  }
}

const NOT_ALLOWED = /^Sandbox blocked a connection to `([a-z0-9.:-]{1,253})`$/

/** The chat line. Only a site that is simply not listed can be allowed from the chat. */
export function agentNetworkBlockText(block: AgentNetworkBlock): string {
  switch (block.reason) {
    case 'not-allowed':
      return `Sandbox blocked a connection to \`${block.host}\``
    case 'denied-by-rule':
      return `Sandbox blocked a connection to \`${block.host}\`: a deny rule names it`
    case 'local-address':
      return `Sandbox blocked a connection to \`${block.host}\`: it points to this computer or a cloud metadata address`
  }
}

/** The host an "Allow this site" row offers, or null for a line that can't be allowed. */
export function allowableHostOfBlockText(text: string): string | null {
  return NOT_ALLOWED.exec(text)?.[1] ?? null
}
