import { useEffect, useSyncExternalStore } from 'react'
import type { FleetScreenshotEvent } from '../../../../shared/fleet/screenshot-suggest'

const SUGGESTION_LIFETIME_MS = 60_000

type Attach = (paths: string[]) => void
type Suggestion = FleetScreenshotEvent & { owner: HTMLElement | null }

let current: Suggestion | null = null
let expiry: ReturnType<typeof setTimeout> | null = null
let lastFocused: HTMLElement | null = null
let unsubscribeMain: (() => void) | null = null
const composers = new Set<HTMLElement>()
const attachByScope = new Map<string, Attach>()
const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of listeners) {
    listener()
  }
}

function shown(element: HTMLElement): boolean {
  return element.isConnected && element.checkVisibility()
}

// The composer you last used wins; otherwise the first one on screen.
function pickOwner(): HTMLElement | null {
  if (lastFocused && composers.has(lastFocused) && shown(lastFocused)) {
    return lastFocused
  }
  return [...composers].find(shown) ?? null
}

function offer(event: FleetScreenshotEvent): void {
  if (expiry) {
    clearTimeout(expiry)
  }
  current = { ...event, owner: pickOwner() }
  expiry = setTimeout(dismissScreenshotSuggestion, SUGGESTION_LIFETIME_MS)
  emit()
}

export function dismissScreenshotSuggestion(): void {
  if (expiry) {
    clearTimeout(expiry)
    expiry = null
  }
  current = null
  emit()
}

function onFocusIn(event: FocusEvent): void {
  const element = event.currentTarget
  if (!(element instanceof HTMLElement)) {
    return
  }
  lastFocused = element
  if (current && current.owner !== element) {
    current = { ...current, owner: element }
    emit()
  }
}

/** Lets a chat composer's root receive screenshot suggestions; returns its unregister. */
export function registerScreenshotComposer(element: HTMLElement): () => void {
  composers.add(element)
  element.addEventListener('focusin', onFocusIn)
  unsubscribeMain ??= window.api.fleet?.screenshots.onScreenshot(offer) ?? null
  return () => {
    composers.delete(element)
    element.removeEventListener('focusin', onFocusIn)
    if (lastFocused === element) {
      lastFocused = null
    }
    if (current?.owner === element) {
      current = { ...current, owner: pickOwner() }
      emit()
    }
  }
}

/** Forca fork: gives the screenshot chip the composer's own attach, the one a Finder drop uses. */
export function useScreenshotAttachTarget(scopeKey: string, attach: Attach): void {
  useEffect(() => {
    attachByScope.set(scopeKey, attach)
    return () => {
      if (attachByScope.get(scopeKey) === attach) {
        attachByScope.delete(scopeKey)
      }
    }
  }, [scopeKey, attach])
}

export function attachScreenshot(scopeKey: string, path: string): boolean {
  const attach = attachByScope.get(scopeKey)
  attach?.([path])
  return attach !== undefined
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The screenshot waiting to be attached, when this composer is the one that should offer it. */
export function useScreenshotSuggestion(element: HTMLElement | null): FleetScreenshotEvent | null {
  return useSyncExternalStore(subscribe, () =>
    current && element && current.owner === element ? current : null
  )
}
