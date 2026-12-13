import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, ChevronDown, ExternalLink, RotateCw } from 'lucide-react'
import { Button } from '../../components/ui/button'
import { ShortcutKeyCombo } from '../../components/ui/ShortcutKeyCombo'
import type {
  FleetLinkWindowState,
  FleetLinkWorkspace
} from '../../../../shared/fleet/link-window-types'
import { WorkspaceDot, WorkspacePicker } from './WorkspacePicker'

const isMac = navigator.userAgent.includes('Mac')
const COPIED_MS = 1400

function linkApi() {
  const api = window.api.fleet?.link
  if (!api) {
    throw new Error('The link window needs a Forca build.')
  }
  return api
}

/** The frame takes a light tint of the destination's project colour, so you see where ⌘O sends. */
function frameStyle(color: string | undefined): React.CSSProperties {
  return {
    backgroundColor: color
      ? `color-mix(in srgb, ${color} 14%, var(--shell-frame))`
      : 'var(--shell-frame)',
    transition: 'background-color 240ms ease'
  }
}

function SiteLabel({ host, title }: { host: string; title: string }): React.JSX.Element {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) {
      return
    }
    const timer = setTimeout(() => setCopied(false), COPIED_MS)
    return () => clearTimeout(timer)
  }, [copied])
  return (
    <button
      type="button"
      title="Copy link (⌘L)"
      onClick={() =>
        void linkApi()
          .copyUrl()
          .then(() => setCopied(true))
      }
      className="flex min-w-0 items-baseline gap-2 rounded-md px-2 py-1 text-left [-webkit-app-region:no-drag] hover:bg-accent/60"
    >
      <span className="shrink-0 text-sm font-medium text-foreground">
        {copied ? 'Link copied' : host}
      </span>
      {copied ? null : <span className="truncate text-xs text-muted-foreground">{title}</span>}
    </button>
  )
}

function OpenButton({
  target,
  onOpen,
  onTogglePicker
}: {
  target: FleetLinkWorkspace | null
  onOpen: () => void
  onTogglePicker: () => void
}): React.JSX.Element {
  return (
    <div className="flex shrink-0 items-center overflow-hidden rounded-lg border border-border bg-background shadow-xs [-webkit-app-region:no-drag]">
      <button
        type="button"
        onClick={target ? onOpen : onTogglePicker}
        className="flex h-8 items-center gap-2 pr-2.5 pl-3 text-sm font-medium hover:bg-accent"
      >
        {target ? (
          <>
            <WorkspaceDot color={target.color} />
            <span className="max-w-56 truncate">Open in {target.name}</span>
            <ShortcutKeyCombo size="compact" keys={[isMac ? '⌘' : 'Ctrl', 'O']} />
          </>
        ) : (
          <>
            <span>Choose workspace</span>
            <ShortcutKeyCombo size="compact" keys={[isMac ? '⌘' : 'Ctrl', 'K']} />
          </>
        )}
      </button>
      {target ? (
        <button
          type="button"
          title="Choose another workspace (⌘K)"
          onClick={onTogglePicker}
          className="flex h-8 items-center border-l border-border px-2 text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <ChevronDown className="size-4" />
        </button>
      ) : null}
    </div>
  )
}

export function LinkWindowApp(): React.JSX.Element | null {
  const [state, setState] = useState<FleetLinkWindowState | null>(null)
  const [preview, setPreview] = useState<FleetLinkWorkspace | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const api = linkApi()
    void api.getState().then(setState)
    return api.onState(setState)
  }, [])

  useEffect(() => {
    if (state?.page.title) {
      document.title = state.page.title
    }
  }, [state?.page.title])

  const send = useCallback(async (workspaceId?: string) => {
    const result = await linkApi().send(workspaceId)
    setError(result.ok ? null : result.message)
  }, [])
  const setPickerOpen = useCallback((open: boolean) => {
    setPreview(null)
    void linkApi().setPickerOpen(open)
  }, [])

  if (!state) {
    return null
  }
  const pickerOpen = state.pickerOpen
  const tint = (pickerOpen ? preview : null) ?? state.target

  return (
    <div className="flex h-screen flex-col" style={frameStyle(tint?.color)}>
      <header
        className="flex h-[46px] shrink-0 items-center gap-1 pr-2 [-webkit-app-region:drag]"
        style={{ paddingLeft: isMac ? 84 : 8 }}
      >
        <div className="flex shrink-0 items-center [-webkit-app-region:no-drag]">
          <Button
            variant="ghost-muted"
            size="icon-xs"
            title="Back (⌘[)"
            disabled={!state.page.canGoBack}
            onClick={() => void linkApi().goBack()}
          >
            <ArrowLeft />
          </Button>
          <Button
            variant="ghost-muted"
            size="icon-xs"
            title="Forward (⌘])"
            disabled={!state.page.canGoForward}
            onClick={() => void linkApi().goForward()}
          >
            <ArrowRight />
          </Button>
          <Button
            variant="ghost-muted"
            size="icon-xs"
            title="Reload (⌘R)"
            onClick={() => void linkApi().reload()}
          >
            <RotateCw className={state.page.isLoading ? 'animate-spin' : undefined} />
          </Button>
        </div>
        <SiteLabel host={state.page.host} title={state.page.title} />
        <div className="flex-1" />
        {error ? <span className="truncate px-2 text-xs text-destructive">{error}</span> : null}
        <Button
          variant="ghost-muted"
          size="xs"
          title={isMac ? 'Open in system browser (⌥⌘O)' : 'Open in system browser (Ctrl+Alt+O)'}
          onClick={() => void linkApi().openInSystemBrowser()}
          className="shrink-0 [-webkit-app-region:no-drag]"
        >
          <ExternalLink />
          {state.systemBrowserName ?? 'Browser'}
        </Button>
        <OpenButton
          target={state.target}
          onOpen={() => void send()}
          onTogglePicker={() => setPickerOpen(!pickerOpen)}
        />
      </header>
      <main className="relative min-h-0 flex-1">
        {pickerOpen ? (
          <div className="absolute inset-x-1.5 top-0 bottom-1.5 overflow-hidden rounded-[10px]">
            {state.pageSnapshot ? (
              <img
                alt=""
                src={state.pageSnapshot}
                className="absolute inset-0 size-full object-cover object-top opacity-40 blur-[2px]"
              />
            ) : null}
            <div className="absolute inset-0 flex items-start justify-center bg-background/40 pt-[12vh]">
              <WorkspacePicker
                targetId={state.target?.id ?? null}
                onHighlight={setPreview}
                onChoose={(workspace) => void send(workspace.id)}
                onDismiss={() => setPickerOpen(false)}
              />
            </div>
          </div>
        ) : null}
      </main>
    </div>
  )
}
