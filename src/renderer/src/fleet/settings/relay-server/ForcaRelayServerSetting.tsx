import { useEffect, useId, useState } from 'react'
import { Server } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { MobilePairingPathOption } from '@/components/mobile/pairing/MobilePairingPathOption'
import { OrcaSignInButton } from '@/components/orca-profiles/OrcaSignInProgress'
import { Label } from '@/components/ui/label'
import {
  checkRelayServerChoice,
  relayServersOf,
  sameRelayServerChoice,
  type RelayServerField,
  type RelayServerFieldErrors,
  type RelayServerKind,
  type RelayServerState,
  type RelayServersInUse
} from '../../../../../shared/fleet/relay-server'
import { ORCA_NAME, hostOf } from './relay-server-copy'
import { draftAfterSave, draftChoice, initialDraft } from './relay-server-draft'
import { RelayServerFields } from './RelayServerFields'

// Forca fork (LOCAL-349): Settings → Mobile, which servers Relay uses (fleet/plans/self-hosted-relay.md).

const KINDS: readonly RelayServerKind[] = ['orca', 'orca-sign-in', 'own']

function inUseText(inUse: RelayServersInUse): string {
  const hosts = [inUse.signInUrl, inUse.relayUrl]
  if (inUse.kind === 'orca-sign-in') {
    hosts.push(inUse.tokenUrl)
  }
  return hosts.map(hostOf).join(' · ')
}

export function ForcaRelayServerSetting(): React.JSX.Element | null {
  const t = useTranslate()
  const fieldId = useId()
  const authState = useAppStoreKey('orcaProfileAuthStatus', (status) => status?.state ?? null)
  const signedIn = authState === 'connected' || authState === 'reconnect-required'
  const [state, setState] = useState<RelayServerState | null>(null)
  const [kind, setKind] = useState<RelayServerKind | null>(null)
  const [draft, setDraft] = useState({ signInUrl: '', relayUrl: '', tokenUrl: '' })
  const [errors, setErrors] = useState<RelayServerFieldErrors>({})
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState<'saved' | 'signed-out' | null>(null)

  useEffect(() => {
    let live = true
    void window.api.fleet?.relayServer.get().then((loaded) => {
      if (!live) {
        return
      }
      setState(loaded)
      setKind(loaded.saved?.kind ?? loaded.inUse?.kind ?? null)
      setDraft(initialDraft(loaded))
    })
    return () => {
      live = false
    }
  }, [])

  if (!state) {
    return null
  }
  const locked = state.managed || saving
  const choice = kind === null ? null : draftChoice(kind, draft)
  // Only a new sign-in server signs out; a new relay or token service keeps the sign-in.
  const signInChanges =
    choice !== null &&
    (state.inUse === null || state.inUse.signInUrl !== relayServersOf(choice).signInUrl)
  const dirty = choice !== null && !sameRelayServerChoice(state.saved, choice)

  const editField = (field: RelayServerField, value: string): void => {
    setDraft((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setSaved(null)
  }

  const save = async (): Promise<void> => {
    if (choice === null) {
      return
    }
    const checked = checkRelayServerChoice(choice, state.allowLoopbackHttp)
    if (!checked.ok) {
      setErrors(checked.errors)
      return
    }
    const api = window.api.fleet?.relayServer
    if (!api) {
      return
    }
    setSaving(true)
    const signedInBefore = signedIn
    try {
      const result = await api.set(checked.choice)
      if (result.ok) {
        setState(result.state)
        setDraft((current) => draftAfterSave(current, checked.choice))
        setErrors({})
        setSaved(signedInBefore && result.signedOut ? 'signed-out' : 'saved')
      } else if (result.reason === 'invalid') {
        setErrors(result.errors)
      } else {
        setState(await api.get())
      }
    } catch {
      toast.error(t('fleet.relayServer.saveFailed', 'Could not save the Relay server.'))
    }
    setSaving(false)
  }

  const option = (value: RelayServerKind): { title: string; description: string } => {
    if (value === 'orca') {
      return {
        title: ORCA_NAME,
        description: t(
          'fleet.relayServer.orcaDescription',
          '{{orca}}’s sign-in and relay servers.',
          { orca: ORCA_NAME }
        )
      }
    }
    if (value === 'orca-sign-in') {
      return {
        title: t('fleet.relayServer.orcaSignInTitle', '{{orca}} sign-in, my relay', {
          orca: ORCA_NAME
        }),
        description: t(
          'fleet.relayServer.orcaSignInDescription',
          'Sign in with {{orca}}, so its Slack, Linear and GitHub links and phone alerts work. Your phone’s traffic goes through your own relay.',
          { orca: ORCA_NAME }
        )
      }
    }
    return {
      title: t('fleet.relayServer.ownTitle', 'My server'),
      description: t(
        'fleet.relayServer.ownDescription',
        'Your own sign-in server and relay, like Forca’s relay-auth service.'
      )
    }
  }

  return (
    // Its own settings row, so MobilePane carries one line.
    <div data-settings-row="" className="py-4" data-testid="forca-relay-server">
      <div className="mb-3 flex items-center gap-2">
        <Server className="size-4 text-muted-foreground" />
        <Label>{t('fleet.relayServer.title', 'Relay server')}</Label>
      </div>
      <p className="mb-3 text-xs text-muted-foreground">
        {state.managed
          ? t(
              'fleet.relayServer.managed',
              'Your organization manages this computer, so Relay always uses {{orca}}’s servers.',
              { orca: ORCA_NAME }
            )
          : t(
              'fleet.relayServer.description',
              'Which servers Relay signs in with and sends your phone’s traffic through. Changing the sign-in server signs you out.'
            )}
      </p>
      <div
        role="radiogroup"
        aria-label={t('fleet.relayServer.title', 'Relay server')}
        aria-disabled={locked}
        className="overflow-hidden rounded-md border border-border"
      >
        {KINDS.map((value, index) => (
          <div key={value} className={index > 0 ? 'border-t border-border' : undefined}>
            <MobilePairingPathOption
              selected={kind === value}
              tabIndex={(kind ?? 'orca') === value ? 0 : -1}
              disabled={locked}
              positionInSet={index + 1}
              setSize={KINDS.length}
              onSelect={() => {
                setKind(value)
                setSaved(null)
              }}
              {...option(value)}
            />
            {kind === value && value !== 'orca' ? (
              <RelayServerFields
                idPrefix={fieldId}
                kind={value}
                draft={draft}
                errors={errors}
                allowLoopbackHttp={state.allowLoopbackHttp}
                disabled={locked}
                onChange={editField}
              />
            ) : null}
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p
          className="min-w-0 flex-1 text-xs text-muted-foreground"
          data-testid="relay-server-in-use"
        >
          {state.inUse
            ? `${t('fleet.relayServer.inUse', 'In use')}: ${inUseText(state.inUse)}${
                state.source === 'launch'
                  ? ` (${t('fleet.relayServer.fromLaunch', 'from launch settings')})`
                  : ''
              }`
            : t('fleet.relayServer.notSetUp', 'This build has no Relay servers set yet.')}
        </p>
        {state.managed ? null : (
          <Button
            size="sm"
            disabled={!dirty || saving}
            onClick={() => void save()}
            data-testid="relay-server-save"
          >
            {signedIn && signInChanges
              ? t('fleet.relayServer.saveAndSignOut', 'Save and sign out')
              : t('fleet.relayServer.save', 'Save')}
          </Button>
        )}
      </div>
      {saved && !signedIn && state.inUse ? (
        <div
          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-accent/40 px-3 py-2.5"
          data-testid="relay-server-sign-in"
        >
          <p className="min-w-0 flex-1 text-xs text-muted-foreground" role="status">
            {saved === 'signed-out'
              ? t(
                  'fleet.relayServer.signedOut',
                  'You were signed out, because the other server can’t use that sign-in. Sign in again to use Relay.'
                )
              : t('fleet.relayServer.signInNow', 'Saved. Sign in to use Relay with these servers.')}
          </p>
          <OrcaSignInButton size="sm" className="shrink-0">
            {t('fleet.relayServer.signIn', 'Sign in')}
          </OrcaSignInButton>
        </div>
      ) : null}
    </div>
  )
}
