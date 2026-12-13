// Forca fork: whether the "Meet your first bot" screen is open. Onboarding asks for it once it
// ends; the screen then shows only to a user with no bots, in a root of its own, so it never
// depends on the bots sidebar being shown.
import { useSyncExternalStore } from 'react'
import { useAppStore } from '@/store'
import { readHasBot } from '@/lib/bot-catalog-snapshot'

let open = false
/** What Skip runs: the step onboarding would have taken without this screen. */
let onSkip: (() => void) | null = null
const listeners = new Set<() => void>()

/** How long a request waits for every host's bot list before giving up on the screen. */
const DECIDE_WITHIN_MS = 6_000
const RECHECK_MS = 250

function emit(): void {
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Opens the screen now (the bots sidebar's New bot, before any bot exists). */
export function openFirstBotScreen(): void {
  open = true
  emit()
  void import('./first-bot-root').then(({ mountFirstBotRoot }) => mountFirstBotRoot())
}

/** Closes it. Skip runs what onboarding would have done; a created bot doesn't. */
export function closeFirstBotScreen(skipped: boolean): void {
  open = false
  const skip = onSkip
  onSkip = null
  emit()
  if (skipped) {
    skip?.()
  }
}

/**
 * After onboarding: shows the screen once every host's bot list says the user has none.
 * `fallback` is onboarding's own next step; it runs on Skip, when the user has bots, or when the
 * lists don't answer in time. False when bots are turned off, so the caller goes on as before.
 */
export function requestFirstBotScreen(
  fallback: (() => void) | null = null,
  hasBot: () => boolean | null = readHasBot
): boolean {
  if (useAppStore.getState().settings?.botsEnabled === false) {
    return false
  }
  const startedAt = Date.now()
  const decide = (): void => {
    const answer = hasBot()
    if (answer === false) {
      onSkip = fallback
      openFirstBotScreen()
    } else if (answer === true || Date.now() - startedAt >= DECIDE_WITHIN_MS) {
      fallback?.()
    } else {
      setTimeout(decide, RECHECK_MS)
    }
  }
  decide()
  return true
}

export function isFirstBotScreenOpen(): boolean {
  return open
}

export function useFirstBotScreenOpen(): boolean {
  return useSyncExternalStore(subscribe, isFirstBotScreenOpen)
}
