import { useEffect, useSyncExternalStore } from 'react'
import type { FleetScreenshotEvent } from '../../../../shared/fleet/screenshot-suggest'

const SUGGESTION_LIFETIME_MS = 10 * 60_000
const MAX_SUGGESTED = 6
const CHAT_ROOT = '[data-native-chat-root]'
const COMPOSER_ROOT = '[data-native-chat-composer-scope]'

type Attach = (paths: string[]) => void
type Offer = { shots: readonly FleetScreenshotEvent[]; owner: HTMLElement | null }

const NONE: readonly FleetScreenshotEvent[] = []
let offer: Offer = { shots: NONE, owner: null }
let expiry: ReturnType<typeof setTimeout> | null = null
let lastFocused: HTMLElement | null = null
let unsubscribeMain: (() => void) | null = null
const composers = new Set<HTMLElement>()
// Chats whose transcript shows the offer as a card; their composer then shows nothing.
const cardChats = new Map<Element, number>()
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

function setOffer(next: Offer): void {
  offer = next
  emit()
}

function receive(event: FleetScreenshotEvent): void {
  if (expiry) {
    clearTimeout(expiry)
  }
  expiry = setTimeout(dismissAllScreenshots, SUGGESTION_LIFETIME_MS)
  const shots = [...offer.shots.filter((shot) => shot.path !== event.path), event]
  setOffer({ shots: shots.slice(-MAX_SUGGESTED), owner: pickOwner() })
}

export function dismissAllScreenshots(): void {
  if (expiry) {
    clearTimeout(expiry)
    expiry = null
  }
  setOffer({ shots: NONE, owner: null })
}

export function dismissScreenshot(path: string): void {
  const shots = offer.shots.filter((shot) => shot.path !== path)
  if (shots.length === 0) {
    dismissAllScreenshots()
  } else {
    setOffer({ ...offer, shots })
  }
}

function onFocusIn(event: FocusEvent): void {
  const element = event.currentTarget
  if (!(element instanceof HTMLElement)) {
    return
  }
  lastFocused = element
  if (offer.shots.length > 0 && offer.owner !== element) {
    setOffer({ ...offer, owner: element })
  }
}

/** Lets a chat composer's root receive screenshot offers; returns its unregister. */
export function registerScreenshotComposer(element: HTMLElement): () => void {
  composers.add(element)
  element.addEventListener('focusin', onFocusIn)
  unsubscribeMain ??= window.api.fleet?.screenshots.onScreenshot(receive) ?? null
  return () => {
    composers.delete(element)
    element.removeEventListener('focusin', onFocusIn)
    if (lastFocused === element) {
      lastFocused = null
    }
    if (offer.owner === element) {
      setOffer({ ...offer, owner: pickOwner() })
    }
  }
}

/** A transcript card takes over the offer for its chat; returns its release. */
export function claimScreenshotChat(chatRoot: Element): () => void {
  cardChats.set(chatRoot, (cardChats.get(chatRoot) ?? 0) + 1)
  emit()
  return () => {
    const count = (cardChats.get(chatRoot) ?? 1) - 1
    if (count > 0) {
      cardChats.set(chatRoot, count)
    } else {
      cardChats.delete(chatRoot)
    }
    emit()
  }
}

/** Forca fork: gives the offer the composer's own attach, the one a Finder drop uses. */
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

/** Adds the offered screenshots to the composer that owns the offer, then clears it. */
export function approveScreenshots(): boolean {
  const scopeKey = offer.owner?.getAttribute('data-native-chat-composer-scope')
  const attach = scopeKey ? attachByScope.get(scopeKey) : undefined
  if (!attach || offer.shots.length === 0) {
    return false
  }
  attach(offer.shots.map((shot) => shot.path))
  offer.owner?.querySelector<HTMLElement>('[contenteditable="true"], textarea')?.focus()
  dismissAllScreenshots()
  return true
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The offer for this composer, unless its chat's transcript shows it as a card. */
export function useComposerScreenshots(composer: HTMLElement | null) {
  return useSyncExternalStore(subscribe, () => {
    if (!composer || offer.owner !== composer) {
      return NONE
    }
    const chat = composer.closest(CHAT_ROOT)
    return chat && cardChats.has(chat) ? NONE : offer.shots
  })
}

/** The offer for the chat this element sits in. */
export function useChatScreenshots(chatRoot: Element | null) {
  return useSyncExternalStore(subscribe, () =>
    chatRoot && offer.owner?.closest(CHAT_ROOT) === chatRoot ? offer.shots : NONE
  )
}

export function chatRootOf(element: Element | null): Element | null {
  return element?.closest(CHAT_ROOT) ?? null
}

export function composerRootFor(scopeKey: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(
    `${COMPOSER_ROOT}[data-native-chat-composer-scope="${CSS.escape(scopeKey)}"]`
  )
}
