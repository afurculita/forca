// Forca fork: the sandbox's denial tag. Kept apart from agent-sandbox-policy.ts, which needs
// node:path, so the chat's denial rows (renderer) can read a tag without it.

/** A tag safe inside the profile's string and a log predicate. */
export function agentSandboxTag(sessionId: string | null): string {
  const id = (sessionId ?? '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80)
  return `FORCA_SBX_${id || 'terminal'}`
}

/** The session id a denial tag names, or null for a terminal's or another app's tag. */
export function sessionIdFromAgentSandboxTag(tag: string): string | null {
  const match = /^FORCA_SBX_([A-Za-z0-9_-]+)$/.exec(tag)
  return match && match[1] !== 'terminal' ? match[1] : null
}
