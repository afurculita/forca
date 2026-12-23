import { useEffect, useState } from 'react'
import { Bug, Copy, Gamepad2, Shuffle, Wand2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import type { BrowserLoadError } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import { describeBrowserLoadFailure } from '../../../../../shared/browser/navigation/browser-load-failure'
import { DevServerDownCard } from '../dev-badge/DevServerDownCard'
import { quipSeed, quipsFor } from './error-fun-copy'
import { debugCommands, debugReport, debugRows, suggestAddress } from './error-debug'
import { PacketCatcherGame } from './PacketCatcherGame'

const triesByUrl = new Map<string, number>()

function copy(text: string, done: () => void): void {
  void navigator.clipboard.writeText(text).then(done, () => undefined)
}

/**
 * Forca fork: the browser error page's extra part. A joke, a typo fix, debug details with
 * terminal commands, and a small game to pass the time while the page retries.
 */
export function ErrorPageExtras({
  loadError,
  browserPageId,
  sshRouted
}: {
  loadError: BrowserLoadError
  browserPageId: string
  sshRouted: boolean
}): React.JSX.Element {
  const failure = describeBrowserLoadFailure(loadError, sshRouted ? null : { routed: false })
  const quips = quipsFor(failure.kind)
  const [quipIndex, setQuipIndex] = useState(() => quipSeed(loadError.validatedUrl))
  const [panel, setPanel] = useState<'debug' | 'game' | null>(null)
  const [tries, setTries] = useState(1)
  const [failedAt, setFailedAt] = useState(() => new Date())
  const [copied, setCopied] = useState<string | null>(null)

  useEffect(() => {
    const count = (triesByUrl.get(loadError.validatedUrl) ?? 0) + 1
    triesByUrl.set(loadError.validatedUrl, count)
    setTries(count)
    setFailedAt(new Date())
  }, [loadError.validatedUrl, loadError.code])

  useEffect(() => {
    if (!copied) {
      return
    }
    const timer = setTimeout(() => setCopied(null), 1500)
    return () => clearTimeout(timer)
  }, [copied])

  const suggestion = failure.kind === 'dns' ? suggestAddress(loadError.validatedUrl) : null
  const rows = debugRows(loadError, failure, tries, sshRouted, failedAt)
  const commands = debugCommands(loadError.validatedUrl)

  return (
    <div data-forca-error-extras="">
      {sshRouted ? null : <DevServerDownCard url={loadError.validatedUrl} />}
      <button
        type="button"
        title="Another one"
        onClick={() => setQuipIndex((index) => index + 1)}
        className="group mt-5 flex items-start gap-2 text-left text-sm text-muted-foreground italic hover:text-foreground"
      >
        <span>{quips[quipIndex % quips.length]}</span>
        <Shuffle className="mt-0.5 size-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
      </button>
      {suggestion ? (
        <Button
          size="sm"
          variant="outline"
          className="mt-3"
          onClick={() => void webviewRegistry.get(browserPageId)?.loadURL(suggestion)}
        >
          <Wand2 />
          Try {new URL(suggestion).host} instead
        </Button>
      ) : null}
      <div className="mt-4 flex flex-wrap items-center gap-1">
        <Button
          size="sm"
          variant={panel === 'debug' ? 'secondary' : 'ghost'}
          aria-expanded={panel === 'debug'}
          onClick={() => setPanel(panel === 'debug' ? null : 'debug')}
        >
          <Bug />
          Debug details
        </Button>
        <Button
          size="sm"
          variant={panel === 'game' ? 'secondary' : 'ghost'}
          aria-expanded={panel === 'game'}
          onClick={() => setPanel(panel === 'game' ? null : 'game')}
        >
          <Gamepad2 />
          Play while you wait
        </Button>
      </div>
      {panel === 'debug' ? (
        <div className="mt-3 rounded-md border border-border/70 bg-card p-3">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-xs">
            {rows.map((row) => (
              <div key={row.label} className="contents">
                <dt className="text-muted-foreground">{row.label}</dt>
                <dd className="font-mono break-all text-foreground">{row.value}</dd>
              </div>
            ))}
          </dl>
          {commands.length > 0 ? (
            <>
              <p className="mt-3 text-xs text-muted-foreground">Check it from a terminal</p>
              <ul className="mt-1.5 space-y-1">
                {commands.map((command) => (
                  <li key={command}>
                    <button
                      type="button"
                      onClick={() => copy(command, () => setCopied(command))}
                      className="flex w-full items-center justify-between gap-2 rounded bg-muted/50 px-2 py-1 text-left font-mono text-xs text-foreground hover:bg-muted"
                    >
                      <span className="truncate">{command}</span>
                      <span className="shrink-0 text-muted-foreground">
                        {copied === command ? 'Copied' : <Copy className="size-3" />}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          <Button
            size="sm"
            variant="ghost"
            className="mt-3"
            onClick={() => copy(debugReport(rows, commands), () => setCopied('report'))}
          >
            <Copy />
            {copied === 'report' ? 'Copied' : 'Copy all details'}
          </Button>
        </div>
      ) : null}
      {panel === 'game' ? <PacketCatcherGame /> : null}
    </div>
  )
}
