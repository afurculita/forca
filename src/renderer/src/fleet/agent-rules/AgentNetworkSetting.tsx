// Forca fork: Settings > Agents > "Limit websites", under the sandbox switch
// (fleet/plans/agent-rules-sandbox.md, phase 2, step 5). The site list follows the section's
// "All projects" / project choice; the defaults are shown read-only.
import { useEffect, useState } from 'react'
import { Plus, X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { runtimeTargetForOwnerEnvironment } from '@/runtime/rpc/targets/runtime-client-target'
import { extractIpcErrorMessage } from '@/runtime/errors/ipc-error'
import { normalizeSitePattern } from '../../../../shared/fleet/agent-sandbox/agent-network-sites'
import type { AgentRulesSource } from './use-agent-rules'

const TIMEOUT_MS = 15_000

type SiteChangeResult =
  | { ok: true; sites: string[] }
  | {
      ok: false
      reason: 'invalid-site' | 'duplicate' | 'not-found' | 'unsupported-repo'
      sites: string[] | null
    }

function target(source: AgentRulesSource) {
  return source.repo ? { scope: 'project' as const, repo: source.repo } : { scope: 'all' as const }
}

function SiteList({ source }: { source: AgentRulesSource }): React.JSX.Element {
  const t = useTranslate()
  const [sites, setSites] = useState<string[] | null | undefined>(undefined)
  const [draft, setDraft] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const { environmentId, repo } = source

  useEffect(() => {
    let current = true
    setSites(undefined)
    void callRuntimeRpc<{ sites: string[] | null }>(
      runtimeTargetForOwnerEnvironment(environmentId),
      'agentRules.sites',
      target({ environmentId, repo }),
      { timeoutMs: TIMEOUT_MS }
    ).then(
      (read) => current && setSites(read.sites),
      () => current && setSites(null)
    )
    return () => {
      current = false
    }
  }, [environmentId, repo])

  const refusal = (reason: Exclude<SiteChangeResult, { ok: true }>['reason']): string => {
    switch (reason) {
      case 'invalid-site':
        return t(
          'fleet.agentNetwork.invalidSite',
          'Use a host name like example.com, *.example.com or **.example.com.'
        )
      case 'duplicate':
        return t('fleet.agentNetwork.duplicateSite', 'This site is already in the list.')
      case 'not-found':
        return t('fleet.agentNetwork.siteNotFound', 'This site is no longer in the list.')
      case 'unsupported-repo':
        return t(
          'fleet.agentNetwork.unsupportedRepo',
          "This project's agents run on another machine, which keeps its own list."
        )
    }
  }

  const change = (action: 'add' | 'remove', site: string): void => {
    setSaving(true)
    setMessage(null)
    void callRuntimeRpc<SiteChangeResult>(
      runtimeTargetForOwnerEnvironment(environmentId),
      'agentRules.changeSite',
      { ...target({ environmentId, repo }), action, site },
      { timeoutMs: TIMEOUT_MS }
    )
      .then((result) => {
        if (result.sites) {
          setSites(result.sites)
        }
        if (result.ok) {
          setDraft(action === 'add' ? '' : draft)
        } else {
          setMessage(refusal(result.reason))
        }
      })
      .catch((cause: unknown) =>
        setMessage(
          extractIpcErrorMessage(cause, t('fleet.agentNetwork.saveFailed', 'Could not save.'))
        )
      )
      .finally(() => setSaving(false))
  }

  const add = (): void => {
    const parsed = normalizeSitePattern(draft)
    if (!parsed.ok) {
      setMessage(refusal('invalid-site'))
      return
    }
    change('add', parsed.site)
  }

  if (sites === undefined) {
    return (
      <p className="text-xs text-muted-foreground">{t('fleet.agentRules.loading', 'Loading…')}</p>
    )
  }
  if (sites === null) {
    return <p className="text-xs text-muted-foreground">{refusal('unsupported-repo')}</p>
  }
  return (
    <div className="space-y-1.5">
      {sites.length === 0 ? (
        <p className="text-xs text-muted-foreground italic">
          {t('fleet.agentNetwork.noSites', 'No sites added yet.')}
        </p>
      ) : (
        <ul className="flex flex-wrap gap-1.5">
          {sites.map((site) => (
            <li
              key={site}
              className="inline-flex max-w-full items-center gap-1 rounded-md border border-border bg-muted/40 py-0.5 pr-0.5 pl-2 font-mono text-xs"
            >
              <span className="truncate" title={site}>
                {site}
              </span>
              <Button
                type="button"
                variant="ghost-muted"
                size="icon-xs"
                disabled={saving}
                aria-label={t('fleet.agentNetwork.removeSite', 'Remove {{site}}', { site })}
                onClick={() => change('remove', site)}
              >
                <X />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex items-center gap-1.5"
        onSubmit={(event) => {
          event.preventDefault()
          add()
        }}
      >
        <Input
          variant="code"
          className="h-7"
          value={draft}
          placeholder={t('fleet.agentNetwork.sitePlaceholder', 'example.com')}
          aria-label={t('fleet.agentNetwork.addSiteLabel', 'Website to allow')}
          onChange={(event) => setDraft(event.target.value)}
        />
        <Button type="submit" variant="outline" size="xs" disabled={saving || !draft.trim()}>
          <Plus />
          {t('fleet.agentNetwork.addSite', 'Add')}
        </Button>
      </form>
      {message ? <p className="text-xs text-destructive">{message}</p> : null}
    </div>
  )
}

export function AgentNetworkSetting({
  limitNetwork,
  defaultSites,
  saving,
  onChange,
  sitesSource
}: {
  limitNetwork: boolean
  defaultSites: readonly string[]
  saving: boolean
  onChange: (limitNetwork: boolean) => void
  /** Whose list to edit: all projects on the host, or one project. */
  sitesSource: AgentRulesSource | null
}): React.JSX.Element {
  const t = useTranslate()
  const title = t('fleet.agentNetwork.title', 'Limit websites (beta)')
  const description = t(
    'fleet.agentNetwork.description',
    'Sandboxed agents reach only the sites below, package registries, GitHub and their own service. Other sites are blocked, and the chat offers "Allow this site". Applies to agents started after you change it.'
  )
  return (
    <div className="space-y-3 border-l border-border py-1 pl-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 shrink space-y-0.5">
          <Label>{title}</Label>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
        <Switch
          checked={limitNetwork}
          disabled={saving}
          aria-label={title}
          onCheckedChange={onChange}
        />
      </div>
      {limitNetwork ? (
        <>
          <div className="space-y-1.5">
            <h4 className="text-xs font-semibold">
              {sitesSource?.repo
                ? t('fleet.agentNetwork.projectSites', 'Sites for this project')
                : t('fleet.agentNetwork.allSites', 'Sites for all projects')}
            </h4>
            {sitesSource ? <SiteList source={sitesSource} /> : null}
          </div>
          <details className="text-xs text-muted-foreground">
            <summary className="cursor-pointer">
              {t('fleet.agentNetwork.defaults', 'Always allowed ({{count}})', {
                count: defaultSites.length
              })}
            </summary>
            <p className="mt-1">
              {t(
                'fleet.agentNetwork.defaultsNote',
                "Plus each agent's own API and sign-in sites. A WebFetch(domain:…) deny rule blocks a site even if it is listed."
              )}
            </p>
            <ul className="mt-1 flex flex-wrap gap-1.5">
              {defaultSites.map((site) => (
                <li key={site} className="rounded-md border border-border px-2 py-0.5 font-mono">
                  {site}
                </li>
              ))}
            </ul>
          </details>
        </>
      ) : null}
    </div>
  )
}
