// The Design view of a design artifact's `index.html`: the page itself, device sizes, and the
// controls that send rounds to the workspace's agent. Source stays one toggle away in the header.
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { ExternalLink, Hammer, Monitor, Send, Smartphone, Tablet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { openFileInBrowserTab } from '@/lib/browser/documents/file-preview'
import {
  DESIGN_KINDS,
  designSlugOfEntryPath,
  isDesignStarterHtml,
  type DesignDevice,
  type DesignKind,
  type DesignManifest
} from '../../../../../shared/fleet/design/design-artifact'
import {
  hasDesignSystem,
  readDesignManifest,
  saveDesignManifest,
  startDesignRound
} from '../design-actions'
import { resolveDesignWorkspace } from '../design-workspace-files'
import type { DesignDeliveryOutcome } from '../design-agent-delivery'
import type { DesignRunMode } from '../prompt/compose-design-prompt'
import { DesignPreviewFrame } from './DesignPreviewFrame'

export type DesignViewFile = {
  filePath: string
  worktreeId: string
  runtimeEnvironmentId?: string | null
}

const KIND_LABEL: Record<DesignKind, string> = {
  prototype: 'Web page',
  mobile: 'Mobile app',
  deck: 'Slide deck'
}

const DEVICES: { id: DesignDevice; label: string; icon: typeof Monitor }[] = [
  { id: 'desktop', label: 'Desktop', icon: Monitor },
  { id: 'tablet', label: 'Tablet', icon: Tablet },
  { id: 'phone', label: 'Phone', icon: Smartphone }
]

function deliveryMessage(outcome: DesignDeliveryOutcome): string | null {
  switch (outcome.status) {
    case 'sent-to-running':
      return `Sent to ${outcome.title}. The page updates here as it works.`
    case 'launched':
      return 'Started an agent in a new tab. The page updates here as it works.'
    case 'no-agent':
      toast.error('No agent is set up for this workspace. Install or enable one in Settings.')
      return null
    case 'failed':
      toast.error(outcome.reason)
      return null
  }
}

/** Starts a round and reports failures itself; returns the status line to show, if any. */
async function runDesignRound(
  args: Parameters<typeof startDesignRound>[0]
): Promise<string | null> {
  try {
    return deliveryMessage(await startDesignRound(args))
  } catch (error) {
    toast.error(error instanceof Error ? error.message : 'Could not start the design round.')
    return null
  }
}

export function DesignView({
  file,
  content
}: {
  file: DesignViewFile
  content: string
}): React.JSX.Element {
  const slug = designSlugOfEntryPath(file.filePath) ?? 'design'
  const isStarter = isDesignStarterHtml(content)
  const [manifest, setManifest] = useState<DesignManifest | null>(null)
  const [designSystem, setDesignSystem] = useState<boolean | null>(null)
  const [device, setDevice] = useState<DesignDevice | null>(null)
  const [request, setRequest] = useState('')
  const [titleDraft, setTitleDraft] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<string | null>(null)

  // Re-read on every page change: the agent appends its round to design.json as it finishes.
  useEffect(() => {
    const workspace = resolveDesignWorkspace(file.worktreeId, file.runtimeEnvironmentId)
    if (!workspace) {
      return
    }
    let cancelled = false
    void Promise.all([readDesignManifest(workspace, slug), hasDesignSystem(workspace)]).then(
      ([nextManifest, nextHasSystem]) => {
        if (!cancelled) {
          setManifest(nextManifest)
          setDesignSystem(nextHasSystem)
        }
      }
    )
    return () => {
      cancelled = true
    }
  }, [content, file.worktreeId, file.runtimeEnvironmentId, slug])

  const kind = manifest?.kind ?? 'prototype'
  const activeDevice = device ?? (kind === 'mobile' ? 'phone' : 'desktop')
  const title = manifest?.title ?? slug
  const lastRound = manifest?.rounds.at(-1)?.n ?? 0

  const updateManifest = async (
    patch: Partial<Pick<DesignManifest, 'kind' | 'title'>>
  ): Promise<void> => {
    const workspace = resolveDesignWorkspace(file.worktreeId, file.runtimeEnvironmentId)
    if (!workspace || !manifest) {
      return
    }
    const next = { ...manifest, ...patch }
    setManifest(next)
    await saveDesignManifest(workspace, slug, next)
  }

  const run = async (mode: DesignRunMode): Promise<void> => {
    const text = request.trim()
    if (mode !== 'build' && !text) {
      return
    }
    setBusy(true)
    setStatus(null)
    const renamed = titleDraft?.trim()
    if (renamed && renamed !== manifest?.title) {
      await updateManifest({ title: renamed }).catch(() => toast.error('Could not save the title.'))
    }
    const message = await runDesignRound({
      worktreeId: file.worktreeId,
      runtimeEnvironmentId: file.runtimeEnvironmentId,
      slug,
      mode,
      request: text,
      currentHtml: content
    })
    setBusy(false)
    if (message) {
      setStatus(message)
      setRequest('')
    }
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      void run(isStarter ? 'create' : 'revise')
    }
  }

  if (isStarter) {
    return (
      <div className="scrollbar-sleek flex h-full min-h-0 flex-1 flex-col items-center overflow-auto bg-background px-6 py-10">
        <div className="flex w-full max-w-xl flex-col gap-5">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              New design
            </span>
            <input
              aria-label="Design title"
              className="bg-transparent text-xl font-semibold text-foreground outline-none placeholder:text-muted-foreground"
              value={titleDraft ?? title}
              onChange={(event) => setTitleDraft(event.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Kind">
            {DESIGN_KINDS.map((option) => (
              <Button
                key={option}
                role="radio"
                aria-checked={manifest?.kind === option}
                variant={manifest?.kind === option ? 'secondary' : 'ghost-muted'}
                size="sm"
                onClick={() => void updateManifest({ kind: option })}
              >
                {KIND_LABEL[option]}
              </Button>
            ))}
          </div>
          <Textarea
            autoFocus
            rows={6}
            placeholder="Describe what to design: who it is for, what it must say or do, and the feel you want."
            value={request}
            onChange={(event) => setRequest(event.target.value)}
            onKeyDown={onKeyDown}
          />
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              {designSystem === null
                ? ' '
                : designSystem
                  ? 'Uses this project’s design system (design/system/DESIGN.md).'
                  : 'No design system yet: the agent picks one clear direction.'}
            </p>
            <Button disabled={busy || !request.trim()} onClick={() => void run('create')}>
              {busy ? <LoadingSpinner /> : <Send />}
              {busy ? 'Sending…' : 'Design it'}
            </Button>
          </div>
          {busy ? (
            <p className="text-xs text-muted-foreground">Handing the brief to your agent…</p>
          ) : status ? (
            <p className="text-xs text-muted-foreground">{status}</p>
          ) : null}
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-background">
      <div className="flex h-9 shrink-0 items-center gap-2 border-b border-border px-3">
        <span className="truncate text-sm font-medium text-foreground">{title}</span>
        <span className="shrink-0 text-xs text-muted-foreground">
          {KIND_LABEL[kind]}
          {lastRound > 0 ? ` · round ${lastRound}` : ''}
        </span>
        <div className="mx-auto flex items-center gap-0.5" role="radiogroup" aria-label="Device">
          {DEVICES.map(({ id, label, icon: Icon }) => (
            <Button
              key={id}
              role="radio"
              aria-checked={activeDevice === id}
              aria-label={label}
              title={label}
              variant={activeDevice === id ? 'secondary' : 'ghost-muted'}
              size="icon-xs"
              onClick={() => setDevice(id)}
            >
              <Icon />
            </Button>
          ))}
        </div>
        <Button
          variant="ghost-muted"
          size="xs"
          onClick={() =>
            openFileInBrowserTab({ filePath: file.filePath, worktreeId: file.worktreeId })
          }
        >
          <ExternalLink />
          Open in browser
        </Button>
        <Button variant="outline" size="xs" disabled={busy} onClick={() => void run('build')}>
          <Hammer />
          Build it
        </Button>
      </div>
      <DesignPreviewFrame html={content} device={activeDevice} title={title} />
      <div className="flex shrink-0 items-end gap-2 border-t border-border p-2">
        <Textarea
          rows={1}
          className="min-h-8 resize-none"
          placeholder="Ask for a change… (⌘↵ to send)"
          value={request}
          onChange={(event) => setRequest(event.target.value)}
          onKeyDown={onKeyDown}
        />
        <Button size="sm" disabled={busy || !request.trim()} onClick={() => void run('revise')}>
          {busy ? <LoadingSpinner /> : <Send />}
          {busy ? 'Sending…' : 'Send'}
        </Button>
      </div>
      {status ? <p className="shrink-0 px-3 pb-2 text-xs text-muted-foreground">{status}</p> : null}
    </div>
  )
}
