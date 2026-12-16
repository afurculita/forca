import { useEffect, useState } from 'react'
import { localPageAddress } from '../../../../../shared/fleet/local-pages'

// Answers per `.local` name. A name can move (DHCP, /etc/hosts edits), so it is asked again
// after a minute when a page needs it.
const ASK_AGAIN_MS = 60_000
const answers = new Map<string, { value: boolean; at: number }>()

/**
 * For a `*.local` page: whether that name is this Mac. Loopback and `*.localhost` pages are always
 * this Mac, so this only matters for `.local`; it is false until main answers.
 */
export function useLocalNameIsThisMac(pageUrl: string): boolean {
  const address = localPageAddress(pageUrl)
  const host = address?.kind === 'local-name' ? address.host : null
  const [answer, setAnswer] = useState<{ host: string; value: boolean } | null>(null)
  useEffect(() => {
    const api = window.api.fleet?.devServer
    if (!host || !api) {
      return
    }
    const known = answers.get(host)
    if (known) {
      setAnswer({ host, value: known.value })
      if (Date.now() - known.at < ASK_AGAIN_MS) {
        return
      }
    }
    let cancelled = false
    void api.hostIsThisMac(host).then((value) => {
      answers.set(host, { value, at: Date.now() })
      if (!cancelled) {
        setAnswer({ host, value })
      }
    })
    return () => {
      cancelled = true
    }
  }, [host])
  return host !== null && answer?.host === host && answer.value
}
