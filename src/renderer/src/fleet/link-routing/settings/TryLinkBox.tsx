import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store/index'
import { place } from '../land-link'
import { linkReasonText } from '../link-reason-text'
import { useLinkRouting, type LinkFallback } from '../link-routing-store'
import { routeLink, type LinkRoute } from '../route-link'

/**
 * Forca fork (fleet/plans/link-routing.md, "Try a link", from Ardia): paste an address and see
 * where an outside link would go and why, without opening it.
 */

type Tried = { url: string; route: LinkRoute | null } | null

function useFallbackText(fallback: LinkFallback): string {
  const t = useTranslate()
  switch (fallback) {
    case 'on-screen':
      return t('fleet.linkRouting.try.fallbackScreen', 'the workspace on screen')
    case 'last-link':
      return t('fleet.linkRouting.try.fallbackLast', 'where the last link went')
    case 'link-window':
      return t('fleet.linkRouting.try.fallbackWindow', 'the link window')
  }
}

function TryResult({ route }: { route: LinkRoute | null }): React.JSX.Element {
  const t = useTranslate()
  const fallback = useFallbackText(useLinkRouting((state) => state.fallback))
  if (!route) {
    return (
      <p data-testid="fleet-try-link-result" className="text-sm">
        {t('fleet.linkRouting.try.unsure', 'No rule or clue knows it, so it opens in {{place}}.', {
          place: fallback
        })}
      </p>
    )
  }
  let where: string
  if (route.kind === 'tab') {
    const landed = place(useAppStore.getState(), route.worktreeId)
    where = landed
      ? landed.spaceName && landed.spaceName !== landed.name
        ? `${landed.spaceName} · ${landed.name}`
        : landed.name
      : route.worktreeId
  } else if (route.kind === 'on-screen') {
    where = t('fleet.linkRouting.target.onScreen', 'Workspace on screen')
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
    </div>
  )
}

export function TryLinkBox(): React.JSX.Element {
  const t = useTranslate()
  const [value, setValue] = useState('')
  const [tried, setTried] = useState<Tried>(null)
  const [busy, setBusy] = useState(false)
  const run = async (): Promise<void> => {
    const url = value.trim()
    if (!url) {
      return
    }
    const withScheme = /^[a-z]+:\/\//i.test(url) ? url : `https://${url}`
    setBusy(true)
    try {
      setTried({ url: withScheme, route: await routeLink(withScheme) })
    } finally {
      setBusy(false)
    }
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
      {tried ? <TryResult route={tried.route} /> : null}
    </div>
  )
}
