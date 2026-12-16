import { lookup } from 'node:dns/promises'
import { hostname, networkInterfaces } from 'node:os'

// A `.local` name can take a few seconds to answer over mDNS; past this it counts as elsewhere.
const LOOKUP_TIMEOUT_MS = 4_000

function ownAddresses(): Set<string> {
  const addresses = new Set(['127.0.0.1', '::1'])
  for (const entries of Object.values(networkInterfaces())) {
    for (const entry of entries ?? []) {
      addresses.add(entry.address)
    }
  }
  return addresses
}

/** True when `host` resolves to this Mac: a name in /etc/hosts, or this Mac's own mDNS name. */
export async function hostIsThisMac(host: string): Promise<boolean> {
  if (!/^[a-z0-9.-]+$/i.test(host)) {
    return false
  }
  // This Mac's own name (`Name.local`) needs no lookup, and mDNS can be slow or blocked.
  const ownName = hostname().toLowerCase()
  if (host.toLowerCase() === ownName || `${host.toLowerCase()}.local` === ownName) {
    return true
  }
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), LOOKUP_TIMEOUT_MS))
  const found = await Promise.race([lookup(host, { all: true }).catch(() => null), timeout])
  if (!found) {
    return false
  }
  const own = ownAddresses()
  return found.some((entry) => own.has(entry.address) || entry.address.startsWith('127.'))
}
