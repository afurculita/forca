/**
 * Forca fork: tabs left open. A tab you have not looked at for a while — often one a chat opened
 * and nobody went back to — is listed so it is easy to find, show again or close. Same 4 hours as
 * Memory Saver's default, so a page listed here has usually been freed too.
 */
export const LEFT_OPEN_AFTER_MS = 4 * 60 * 60_000

export type LeftOpenCandidate = {
  worktreeId: string
  tabId: string
  /** When you last looked at it: `lastFocusedAt`, else when it was made. */
  lastSeen: number
  /** On screen now, as its group's active tab. */
  shown: boolean
  /** A chat itself; Chats lists those. */
  chat: boolean
  /** Pinned in the tab strip or kept loaded: you chose to keep it. */
  kept: boolean
}

/** The tabs left open, oldest first. */
export function leftOpenTabs<T extends LeftOpenCandidate>(
  candidates: readonly T[],
  now: number,
  afterMs = LEFT_OPEN_AFTER_MS
): T[] {
  return candidates
    .filter((tab) => !tab.shown && !tab.chat && !tab.kept && now - tab.lastSeen >= afterMs)
    .sort((a, b) => a.lastSeen - b.lastSeen)
}

/** "5h", "3d": how long since you looked at it. */
export function leftOpenAge(lastSeen: number, now: number): string {
  const hours = Math.max(0, Math.floor((now - lastSeen) / 3_600_000))
  return hours < 48 ? `${hours}h` : `${Math.floor(hours / 24)}d`
}

/** When you last looked at a tab: when it was last focused, else when it was made. */
export function tabLastSeen(tab: { lastFocusedAt?: number; createdAt: number }): number {
  return tab.lastFocusedAt ?? tab.createdAt
}
