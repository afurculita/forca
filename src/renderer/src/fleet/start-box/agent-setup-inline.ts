// Forca fork (fleet/plans/start-box-results.md, step 5): inside the Start box, an agent's options
// open as rows under it in the same list, not as a side menu that covers the main pane.
import { createContext, useContext } from 'react'

export const AgentSetupInlineContext = createContext(false)

/** True inside the Start box: agent options show inline instead of as a side menu. */
export function useAgentSetupInline(): boolean {
  return useContext(AgentSetupInlineContext)
}

/** Marks the inline options panel, so menu-wide key handlers leave its keys alone. */
export const AGENT_SETUP_INLINE_ATTR = 'data-agent-setup-inline'

export function isInAgentSetupInline(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(`[${AGENT_SETUP_INLINE_ATTR}]`) !== null
}
