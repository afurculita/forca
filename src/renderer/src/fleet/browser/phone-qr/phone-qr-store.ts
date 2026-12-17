import { create } from 'zustand'
import { encodePairingQrDataUrl } from '@/lib/remote-pairing/pairing-qr-data-url'
import { bestReach, phoneUrl, type PhoneReach } from '../../../../../shared/fleet/phone-qr'

// Forca fork (LOCAL-281): which page's phone dialog is open, and working out what it shows.

export type PhoneQrPrompt = {
  browserPageId: string
  pageUrl: string
  port: number
  protocol: 'http' | 'https'
  /** Bind addresses of every listener on the port, from the port scan. */
  bindHosts: readonly string[]
  /** The dev badge's tool label, e.g. `vite`, used for the fix command. */
  kind: string
}

export const usePhoneQrPrompt = create<{
  prompt: PhoneQrPrompt | null
  ask: (prompt: PhoneQrPrompt) => void
  close: () => void
}>((set) => ({
  prompt: null,
  ask: (prompt) => set({ prompt }),
  close: () => set({ prompt: null })
}))

export type PhoneQrView =
  | { kind: 'loading' }
  /** The server listens on loopback only: a phone cannot reach it. */
  | { kind: 'loopback' }
  /** This computer has no address on a local network. */
  | { kind: 'offline' }
  | { kind: 'ready'; address: string; qrDataUrl: string | null }

/** Looks up this computer's network address and draws the QR code for the prompt's page. */
export async function readPhoneQrView(prompt: PhoneQrPrompt): Promise<PhoneQrView> {
  const reach: PhoneReach = bestReach(prompt.bindHosts)
  if (reach.kind === 'loopback') {
    return { kind: 'loopback' }
  }
  const host =
    reach.kind === 'one'
      ? reach.host
      : await (window.api.fleet?.devServer.lanAddress() ?? Promise.resolve(null)).catch(() => null)
  const address = host ? phoneUrl(prompt.pageUrl, host, prompt.port, prompt.protocol) : null
  if (!address) {
    return { kind: 'offline' }
  }
  const { qrDataUrl } = await encodePairingQrDataUrl(address)
  return { kind: 'ready', address, qrDataUrl }
}
