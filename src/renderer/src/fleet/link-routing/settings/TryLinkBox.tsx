import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store/index'
import { place } from '../link-moves'
import { linkReasonText } from '../link-reason-text'
import { useLinkRouting, type LinkFallback } from '../link-routing-store'
import { HANDOFF_APP_NAMES, prepareLink } from '../link-handoff'
import type { LinkRoute } from '../link-route-types'
import { routeLink } from '../route-link'
import { signedInProfile } from '../link-profile'
import { meetingSpaceFor } from '../link-meeting-space'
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
  /** The one profile signed in to the site, when the link would open a new tab there. */
  profile: string | null
  /** A call whose calendar event names a project: that project opens too. */
  meeting: { title: string; space: string; clear: boolean } | null
} | null

/** A web address Forca would route: http(s), with a host that looks like a site. */
export function isTryableLink(href: string): boolean {
  if (!URL.canParse(href)) {
    return false
  }
  const url = new URL(href)
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return false
  }
  return url.hostname === 'localhost' || /[.:]/.test(url.hostname)
}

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

function ProfileLine({ profile }: { profile: string | null }): React.JSX.Element | null {
  const t = useTranslate()
  return profile ? (
    <p className="text-muted-foreground">
      {t(
        'fleet.linkRouting.profile',
        'In your {{profile}} profile, the only one that has used this site',
        {
          profile
        }
      )}
    </p>
  ) : null
}

function MeetingLine({
  meeting
}: {
  meeting: { title: string; space: string; clear: boolean } | null
}): React.JSX.Element | null {
  const t = useTranslate()
  return meeting ? (
    <p className="text-muted-foreground">
      {meeting.clear
        ? t(
            'fleet.linkRouting.try.meeting',
            'Its calendar event “{{title}}” names {{space}}, so that project opens too',
            meeting
          )
        : t(
            'fleet.linkRouting.try.meetingAsk',
            'Its calendar event “{{title}}” may be about {{space}}, so Forca asks before opening it',
            meeting
          )}
    </p>
  ) : null
}

function TryResult({
  route,
  workspace,
  cleaned,
  profile,
  meeting
}: {
  route: LinkRoute | null
  workspace: string | null
  cleaned: string | null
  profile: string | null
  meeting: { title: string; space: string; clear: boolean } | null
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
        <ProfileLine profile={profile} />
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
      <MeetingLine meeting={meeting} />
      <ProfileLine profile={profile} />
      <CleanedLine cleaned={cleaned} />
    </div>
  )
}

export function TryLinkBox(): React.JSX.Element {
  const t = useTranslate()
  const [value, setValue] = useState('')
  const [tried, setTried] = useState<Tried>(null)
  const [invalid, setInvalid] = useState(false)
  const [busy, setBusy] = useState(false)
  const [app, setApp] = useState(NO_SENDER)
  const [title, setTitle] = useState('')
  const senders = useLinkRouting((state) => state.senders)
  const smart = useLinkRouting((state) => state.smart)
  const sender = senders.find((known) => known.app === app)
  // The box sits at the bottom of Settings › Links; the answer would land below the screen.
  const answer = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (tried || invalid) {
      answer.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }
  }, [tried, invalid])
  const run = async (): Promise<void> => {
    const url = value.trim()
    if (!url) {
      return
    }
    const withScheme = /^[a-z]+:\/\//i.test(url) ? url : `https://${url}`
    setInvalid(!isTryableLink(withScheme))
    if (!isTryableLink(withScheme)) {
      setTried(null)
      return
    }
    setBusy(true)
    const clue = sender ? { ...sender, title: title.trim() || null } : null
    const cleaned = await prepareLink(withScheme, smart).catch(() => withScheme)
    const route = await routeLink(cleaned, undefined, clue).catch(() => null)
    // As a landing does: only a new tab picks a profile; an open tab or an app keeps its own.
    const newTab = !route || (route.kind === 'tab' && !route.tabId)
    const profile = newTab ? await signedInProfile(cleaned) : null
    // As a landing does: a call link also opens the project its calendar event names.
    const call = route?.reason.clue === 'meeting' || (route?.kind === 'app' && route.app === 'zoom')
    const meeting = call ? await meetingSpaceFor(cleaned).catch(() => null) : null
    setTried({
      route,
      workspace: workspaceText(route),
      cleaned: cleaned === withScheme ? null : cleaned,
      profile: profile?.label ?? null,
      meeting: meeting
        ? { title: meeting.title, space: meeting.spaceName, clear: meeting.clear }
        : null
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
          onChange={(event) => {
            setValue(event.target.value)
            setInvalid(false)
          }}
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
      <div ref={answer}>
        {invalid ? (
          <p data-testid="fleet-try-link-result" className="text-sm text-muted-foreground">
            {t(
              'fleet.linkRouting.try.invalid',
              'That is not a web address. Paste a link that starts with https:// or a site name.'
            )}
          </p>
        ) : null}
        {tried ? (
          <TryResult
            route={tried.route}
            workspace={tried.workspace}
            cleaned={tried.cleaned}
            profile={tried.profile}
            meeting={tried.meeting}
          />
        ) : null}
      </div>
    </div>
  )
}
