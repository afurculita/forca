import {
  relayServersOf,
  type RelayServerChoice,
  type RelayServerKind,
  type RelayServers,
  type RelayServerState
} from '../../../../../shared/fleet/relay-server'

// What the Settings form holds while the user types. "My server" uses signInUrl, "Orca sign-in,
// my relay" uses tokenUrl; both name the same kind of service (fleet/relay-auth), so each starts
// from the other.

export type RelayServerDraft = RelayServers

export function initialDraft(state: RelayServerState): RelayServerDraft {
  const saved = state.saved && state.saved.kind !== 'orca' ? state.saved : null
  const from = saved
    ? { ...relayServersOf(saved), kind: saved.kind }
    : state.inUse && state.inUse.kind !== 'orca'
      ? state.inUse
      : null
  if (!from) {
    return { signInUrl: '', relayUrl: '', tokenUrl: '' }
  }
  const service = from.kind === 'own' ? from.signInUrl : from.tokenUrl
  return { signInUrl: service, relayUrl: from.relayUrl, tokenUrl: service }
}

export function draftChoice(kind: RelayServerKind, draft: RelayServerDraft): RelayServerChoice {
  if (kind === 'orca') {
    return { kind }
  }
  if (kind === 'own') {
    return { kind, signInUrl: draft.signInUrl.trim(), relayUrl: draft.relayUrl.trim() }
  }
  return { kind, relayUrl: draft.relayUrl.trim(), tokenUrl: draft.tokenUrl.trim() }
}

/** The draft after a save, with the cleaned addresses of the saved choice. */
export function draftAfterSave(
  draft: RelayServerDraft,
  choice: RelayServerChoice
): RelayServerDraft {
  if (choice.kind === 'own') {
    return { ...draft, signInUrl: choice.signInUrl, relayUrl: choice.relayUrl }
  }
  if (choice.kind === 'orca-sign-in') {
    return { ...draft, relayUrl: choice.relayUrl, tokenUrl: choice.tokenUrl }
  }
  return draft
}
