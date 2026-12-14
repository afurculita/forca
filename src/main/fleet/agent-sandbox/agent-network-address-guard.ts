// Forca fork: an allowed site must not resolve to this Mac or a cloud metadata address
// (fleet/plans/agent-rules-sandbox.md, phase 2, step 5). Ported from sandbox-runtime's
// resolved-address-guard.ts (see src/shared/fleet/agent-sandbox/NOTICE): resolve once, drop
// refused addresses, and dial an address that passed, so DNS can't change between check and dial.
import { lookup } from 'node:dns/promises'
import { BlockList, isIP } from 'node:net'
import { networkInterfaces } from 'node:os'

// Cloud metadata endpoints outside link-local space (sandbox-runtime's list).
const CLOUD_METADATA = [
  '100.100.100.200',
  '168.63.129.16',
  '192.0.0.192',
  'fd00:ec2::/32',
  'fd20:ce::254',
  'fd00:c1::a9fe:a9fe',
  'fd00:42::42',
  'fd00:a9fe:a9fe::1',
  'fd00:100::100:200'
]

const REFUSED_RANGES = [
  '127.0.0.0/8',
  '::1/128',
  '0.0.0.0/8',
  '::/128',
  '169.254.0.0/16',
  'fe80::/10',
  '224.0.0.0/4',
  'ff00::/8',
  '255.255.255.255/32',
  ...CLOUD_METADATA
]

function addRange(list: BlockList, range: string): void {
  const [address = '', prefix] = range.split('/')
  const family = isIP(address) === 6 ? 'ipv6' : 'ipv4'
  try {
    if (prefix === undefined) {
      list.addAddress(address, family)
    } else {
      list.addSubnet(address, Number(prefix), family)
    }
  } catch {
    // A malformed entry (an odd interface address) is skipped.
  }
}

const refused = new BlockList()
for (const range of REFUSED_RANGES) {
  addRange(refused, range)
}

/** The IPv4 address an IPv4-mapped or -compatible IPv6 answer carries. */
function carriedIpv4(address: string): string | null {
  const match = /^::(?:ffff:)?(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(address)
  return match?.[1] ?? null
}

function isRefused(address: string, local: BlockList): boolean {
  const family = isIP(address)
  if (family === 0) {
    return true
  }
  const v4 = carriedIpv4(address)
  const forms: [string, 'ipv4' | 'ipv6'][] = [[address, family === 6 ? 'ipv6' : 'ipv4']]
  if (v4) {
    forms.push([v4, 'ipv4'])
  }
  return forms.some(([form, kind]) => refused.check(form, kind) || local.check(form, kind))
}

function localAddresses(): BlockList {
  const list = new BlockList()
  try {
    for (const entries of Object.values(networkInterfaces())) {
      for (const entry of entries ?? []) {
        addRange(list, entry.address.replace(/%.*$/, ''))
      }
    }
  } catch {
    // No interface list: the fixed ranges still apply.
  }
  return list
}

export class AgentNetworkAddressRefused extends Error {}

export type AddressLookup = (host: string) => Promise<{ address: string; family: number }[]>

const systemLookup: AddressLookup = (host) => lookup(host, { all: true, verbatim: true })

/** An address of `host` the proxy may dial; throws AgentNetworkAddressRefused when every
 *  answer is this Mac, link-local, multicast or a cloud metadata address. */
export async function safeAgentNetworkAddress(
  host: string,
  resolve: AddressLookup = systemLookup
): Promise<string> {
  const local = localAddresses()
  if (isIP(host) !== 0) {
    if (isRefused(host, local)) {
      throw new AgentNetworkAddressRefused(`${host} is a local or metadata address`)
    }
    return host
  }
  const answers = await resolve(host)
  const kept = answers.find((answer) => !isRefused(answer.address, local))
  if (!kept) {
    throw new AgentNetworkAddressRefused(`${host} resolves to a local or metadata address`)
  }
  return kept.address
}
