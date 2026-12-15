// Forca fork: a turn that only asked for a recap is no news. Forca sends Claude's `/recap` itself
// when you come back to a chat, and you look at the chat when you type it, so its end raises no
// alert, no phone push and no unread dot.

const RECAP_ONLY = /^\/recap\s*$/i

type TurnEndState = {
  summary: { latestPrompt: string }
  latestRequest: { kind: string } | null
}

export function isRecapOnlyTurn(state: TurnEndState): boolean {
  return state.latestRequest?.kind === 'turn' && RECAP_ONLY.test(state.summary.latestPrompt.trim())
}
