import type { BrowserLoadError } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import type { BrowserLoadFailureDescription } from '../../../../../shared/browser/navigation/browser-load-failure'
import { codeMeaning } from './error-fun-copy'

const POPULAR_HOSTS = [
  'google.com',
  'github.com',
  'youtube.com',
  'wikipedia.org',
  'reddit.com',
  'twitter.com',
  'x.com',
  'linkedin.com',
  'stackoverflow.com',
  'amazon.com',
  'news.ycombinator.com',
  'localhost'
]

function editDistance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let diagonal = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const above = row[j]
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1))
      diagonal = above
    }
  }
  return row[b.length]
}

/** The registrable name, e.g. en.wikipedia.org → wikipedia.org, foo.bbc.co.uk → bbc.co.uk. */
function parentDomain(hostname: string): string | null {
  const labels = hostname.split('.')
  const keep =
    labels.length >= 3 && labels.at(-1)!.length === 2 && labels.at(-2)!.length <= 3 ? 3 : 2
  return labels.length > keep ? labels.slice(-keep).join('.') : null
}

/** A likely address the person meant, for DNS failures only. */
export function suggestAddress(url: string): string | null {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }
  const hostname = parsed.hostname.replace(/^www\./, '')
  const close = POPULAR_HOSTS.find((host) => {
    const distance = editDistance(hostname, host)
    return distance > 0 && distance <= 2
  })
  const target = close ?? parentDomain(hostname)
  if (!target) {
    return null
  }
  return `${parsed.protocol}//${target}/`
}

type NetworkInformation = { effectiveType?: string; rtt?: number; downlink?: number }

function networkLine(): string {
  const online = navigator.onLine ? 'online' : 'offline'
  const connection = (navigator as Navigator & { connection?: NetworkInformation }).connection
  if (!connection) {
    return online
  }
  const parts = [online]
  if (connection.effectiveType) {
    parts.push(connection.effectiveType)
  }
  if (typeof connection.rtt === 'number') {
    parts.push(`~${connection.rtt} ms round trip`)
  }
  if (typeof connection.downlink === 'number') {
    parts.push(`${connection.downlink} Mbps`)
  }
  return parts.join(' · ')
}

export type DebugRow = { label: string; value: string }

export function debugRows(
  loadError: BrowserLoadError,
  failure: BrowserLoadFailureDescription,
  tries: number,
  sshRouted: boolean,
  failedAt: Date
): DebugRow[] {
  const rows: DebugRow[] = [
    { label: 'URL', value: loadError.validatedUrl },
    { label: 'Error', value: `${failure.errorName ?? loadError.description} (${loadError.code})` }
  ]
  const meaning = codeMeaning(loadError.code)
  if (meaning) {
    rows.push({ label: 'Means', value: meaning })
  }
  rows.push(
    { label: 'Kind', value: failure.kind },
    { label: 'Route', value: sshRouted ? 'through the SSH host' : 'direct from this computer' },
    { label: 'Network', value: networkLine() },
    { label: 'Failed at', value: failedAt.toLocaleTimeString() },
    { label: 'Tries', value: String(tries) }
  )
  if (failure.recovery) {
    rows.push({
      label: 'Auto retry',
      value: failure.recovery === 'online' ? 'when the network returns' : 'polling with backoff'
    })
  }
  return rows
}

/** Shell commands that check the same thing from a terminal. */
export function debugCommands(url: string): string[] {
  try {
    const parsed = new URL(url)
    const port = parsed.port || (parsed.protocol === 'https:' ? '443' : '80')
    return [
      `dig +short ${parsed.hostname}`,
      `nc -vz ${parsed.hostname} ${port}`,
      `curl -sSI ${parsed.href}`
    ]
  } catch {
    return []
  }
}

export function debugReport(rows: DebugRow[], commands: string[]): string {
  return [...rows.map((row) => `${row.label}: ${row.value}`), '', ...commands].join('\n')
}
