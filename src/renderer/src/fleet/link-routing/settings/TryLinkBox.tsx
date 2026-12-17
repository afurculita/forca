import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store/index'
import { place } from '../link-moves'
import { linkReasonText } from '../link-reason-text'
import { useLinkRouting, type LinkFallback } from '../link-routing-store'
import { HANDOFF_APP_NAMES, prepareLink } from '../link-handoff'
import { routeLink, type LinkRoute } from '../route-link'
import { NO_SENDER, SenderSelect } from './AddRuleForm'

/**
 * Forca fork (fleet/plans/link-routing.md, "Try a link", from Ardia): paste an address and see
 * where an outside link would go and why, without opening it.
 */

/** The route found, with its workspace's name read when Try was pressed. */
type Tried = {
  route: LinkRoute | null
  workspace: string | null
  /** The address after cleaning, when it differs from what was pasted. */
  cleaned: string | null
} | null

function workspaceText(route: LinkRoute | null): string | null {
  if (route?.kind !== 'tab') {
    return null
  }
  const landed = place(useAppStore.getState(), route.worktreeId)
  if (!landed) {
    return route.worktreeId
  }
  return landed.spaceName && landed.spaceName !== landed.name
    ? `${landed.spaceName} · ${landed.name}`
    : landed.name
}

function useFallbackText(fallback: LinkFallback): string {
  const t = useTranslate()
  switch (fallback) {
    case 'on-screen':
      return t('fleet.linkRouting.try.fallbackScreen', 'the workspace on screen')
    case 'last-link':
      return t('fleet.linkRouting.try.fallbackLast', 'where the last link went')
    case 'link-window':
      return t('fleet.linkRouting.try.fallbackWindow', 'the link window')
    case 'unsorted':
      return t('fleet.linkRouting.try.fallbackUnsorted', 'the Unsorted list in the sidebar')
  }
}

function CleanedLine({ cleaned }: { cleaned: string | null }): React.JSX.Element | null {
  const t = useTranslate()
  return cleaned ? (
    <p className="text-muted-foreground [overflow-wrap:anywhere]">
      {t('fleet.linkRouting.try.cleaned', 'Cleaned to {{address}}', { address: cleaned })}
    </p>
  ) : null
}

function TryResult({
  route,
  workspace,
  cleaned
}: {
  route: LinkRoute | null
  workspace: string | null
  cleaned: string | null
}): React.JSX.Element {
  const t = useTranslate()
  const fallbackSetting = useLinkRouting((state) => state.fallback)
  const fallback = useFallbackText(fallbackSetting)
  if (!route) {
    return (
      <div data-testid="fleet-try-link-result" className="text-sm">
        <p>
          {t(
            'fleet.linkRouting.try.unsure',
            'No rule or clue knows it, so it opens in {{place}}.',
            { place: fallback }
          )}
        </p>
        <CleanedLine cleaned={cleaned} />
      </div>
    )
  }
  let where: string
  if (route.kind === 'tab') {
    where = workspace ?? route.worktreeId
  } else if (route.kind === 'on-screen') {
    where = t('fleet.linkRouting.target.onScreen', 'Workspace on screen')
  } else if (route.kind === 'app') {
    where = HANDOFF_APP_NAMES[route.app]
  } else if (route.kind === 'link-window') {
    where = t('fleet.linkRouting.target.linkWindow', 'Link window')
  } else {
    where = t('fleet.linkRouting.target.systemBrowser', 'System browser')
  }
  return (
    <div data-testid="fleet-try-link-result" className="text-sm">
      <p className="font-medium">
        {t('fleet.linkRouting.try.goesTo', 'Goes to {{place}}', { place: where })}
      </p>
      <p className="text-muted-foreground">{linkReasonText(t, route.reason)}</p>
      <CleanedLine cleaned={cleaned} />
    </div>
  )
}

export function TryLinkBox(): React.JSX.Element {
  const t = useTranslate()
  const [value, setValue] = useState('')
  const [tried, setTried] = useState<Tried>(null)
  const [busy, setBusy] = useState(false)
  const [app, setApp] = useState(NO_SENDER)
  const [title, setTitle] = useState('')
  const senders = useLinkRouting((state) => state.senders)
  const smart = useLinkRouting((state) => state.smart)
  const sender = senders.find((known) => known.app === app)
  const run = async (): Promise<void> => {
    const url = value.trim()
    if (!url) {
      return
    }
    const withScheme = /^[a-z]+:\/\//i.test(url) ? url : `https://${url}`
    setBusy(true)
    const clue = sender ? { ...sender, title: title.trim() || null } : null
    const cleaned = await prepareLink(withScheme, smart).catch(() => withScheme)
    const route = await routeLink(cleaned, undefined, clue).catch(() => null)
    setTried({
      route,
      workspace: workspaceText(route),
      cleaned: cleaned === withScheme ? null : cleaned
    })
    setBusy(false)
  }
  return (
    <div className="flex flex-col gap-3 py-2">
      <form
        className="flex items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          void run()
        }}
      >
        <Input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="https://github.com/acme/api/pull/42"
          aria-label={t('fleet.linkRouting.try.label', 'Link to try')}
          className="h-8 flex-1"
        />
        <Button type="submit" size="sm" disabled={!value.trim() || busy}>
          {t('fleet.linkRouting.try.button', 'Try')}
        </Button>
      </form>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">
          {t('fleet.linkRouting.try.from', 'Sent from')}
        </span>
        <SenderSelect
          value={app}
          onChange={setApp}
          noneLabel={t('fleet.linkRouting.try.noSender', 'No app')}
        />
        {sender ? (
          <Input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={t('fleet.linkRouting.try.titlePlaceholder', 'Its window title, if any')}
            aria-label={t('fleet.linkRouting.try.title', 'Sender window title')}
            className="h-8 min-w-40 flex-1"
          />
        ) : null}
      </div>
      {tried ? (
        <TryResult route={tried.route} workspace={tried.workspace} cleaned={tried.cleaned} />
      ) : null}
    </div>
  )
}
