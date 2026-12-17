import { create } from 'zustand'
import type { FleetPublicLink } from '../../../../../shared/fleet/public-link'

// Forca fork (LOCAL-282): the public links main runs (one per port), and which page's
// "Share public link" confirm dialog is open.

export type PublicLinkPrompt = {
  browserPageId: string
  port: number
  protocol: 'http' | 'https'
}

type PublicLinkState = {
  /** Running tunnels by port. Replaced whole on every change from main. */
  links: Readonly<Record<number, FleetPublicLink>>
  prompt: PublicLinkPrompt | null
  ask: (prompt: PublicLinkPrompt) => void
  close: () => void
}

export const usePublicLinks = create<PublicLinkState>((set) => ({
  links: {},
  prompt: null,
  ask: (prompt) => set({ prompt }),
  close: () => set({ prompt: null })
}))

function setLinks(links: readonly FleetPublicLink[]): void {
  usePublicLinks.setState({
    links: Object.fromEntries(links.map((link) => [link.port, link]))
  })
}

let synced = false

/** Starts following main's tunnels; safe to call from every badge. */
export function syncPublicLinks(): void {
  const api = window.api.fleet?.devServer.publicLink
  if (synced || !api) {
    return
  }
  synced = true
  api.onChanged(setLinks)
  void api.list().then(setLinks)
}
