import type { SpaceId } from '../../spaces/spaces-model'

/** A tab of any kind (chat, terminal, file, page…) in one workspace. */
export type SpaceTabRef = { worktreeId: string; tabId: string }

/** Tabs pinned as space tabs: they stay in their own workspace and show in the space's side pane. */
export type SpaceTabPinsSaved = { pins: Record<SpaceId, SpaceTabRef[]> }

function isRef(value: unknown): value is SpaceTabRef {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as SpaceTabRef).worktreeId === 'string' &&
    typeof (value as SpaceTabRef).tabId === 'string'
  )
}

export function parseSpaceTabPins(raw: unknown): SpaceTabPinsSaved {
  const pins: Record<SpaceId, SpaceTabRef[]> = {}
  const source = (raw as { pins?: unknown } | null)?.pins
  if (typeof source === 'object' && source !== null) {
    for (const [space, list] of Object.entries(source)) {
      if (Array.isArray(list)) {
        pins[space] = list.filter(isRef).map(({ worktreeId, tabId }) => ({ worktreeId, tabId }))
      }
    }
  }
  return { pins }
}

export function sameRef(a: SpaceTabRef, b: SpaceTabRef): boolean {
  return a.worktreeId === b.worktreeId && a.tabId === b.tabId
}

/** Pins a tab to one space; a tab is a space tab of one space at most. */
export function pinTab(
  pins: Record<SpaceId, SpaceTabRef[]>,
  space: SpaceId,
  tab: SpaceTabRef
): Record<SpaceId, SpaceTabRef[]> {
  const next = unpinTab(pins, tab)
  return { ...next, [space]: [...(next[space] ?? []), tab] }
}

export function unpinTab(
  pins: Record<SpaceId, SpaceTabRef[]>,
  tab: SpaceTabRef
): Record<SpaceId, SpaceTabRef[]> {
  const next: Record<SpaceId, SpaceTabRef[]> = {}
  for (const [space, list] of Object.entries(pins)) {
    const kept = list.filter((entry) => !sameRef(entry, tab))
    if (kept.length > 0) {
      next[space] = kept
    }
  }
  return next
}
