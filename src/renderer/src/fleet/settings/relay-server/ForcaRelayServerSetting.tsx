import { useEffect, useId, useState } from 'react'
import { Server } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { MobilePairingPathOption } from '@/components/mobile/pairing/MobilePairingPathOption'
import { OrcaSignInButton } from '@/components/orca-profiles/OrcaSignInProgress'
import {
  ORCA_RELAY_SERVERS,
  checkOwnRelayServers,
  type RelayServerAddressError,
  type RelayServerChoice,
  type RelayServerState
} from '../../../../../shared/fleet/relay-server'
import { ORCA_NAME, hostOf, relayAddressErrorText } from './relay-server-copy'

// Forca fork (LOCAL-349): Settings → Mobile, which servers Relay uses (fleet/plans/self-hosted-relay.md).

type Kind = RelayServerChoice['kind']
type FieldErrors = { signInUrl?: RelayServerAddressError; relayUrl?: RelayServerAddressError }

function initialOwn(state: RelayServerState): { signInUrl: string; relayUrl: string } {
  if (state.saved?.kind === 'own') {
    return state.saved
  }
  return state.inUse?.kind === 'own' ? state.inUse : { signInUrl: '', relayUrl: '' }
}

function AddressField({
  id,
  label,
  value,
  placeholder,
  error,
  disabled,
  onChange
}: {
  id: string
  label: string
  value: string
  placeholder: string
  error: string | null
  disabled: boolean
  onChange: (value: string) => void
}): React.JSX.Element {
  const errorId = `${id}-error`
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} variant="dialog-field">
        {label}
      </Label>
      <Input
        id={id}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        spellCheck={false}
        autoComplete="off"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {error ? (
        <p id={errorId} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function ForcaRelayServerSetting(): React.JSX.Element | null {
  const t = useTranslate()
  const fieldId = useId()
  const authState = useAppStoreKey('orcaProfileAuthStatus', (status) => status?.state ?? null)
  const signedIn = authState === 'connected' || authState === 'reconnect-required'
  const [state, setState] = useState<RelayServerState | null>(null)
  const [kind, setKind] = useState<Kind | null>(null)
  const [own, setOwn] = useState({ signInUrl: '', relayUrl: '' })
  const [errors, setErrors] = useState<FieldErrors>({})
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
      setOwn(initialOwn(loaded))
    })
    return () => {
      live = false
    }
  }, [])

  if (!state) {
    return null
  }
  const locked = state.managed || saving
  const target = kind === 'orca' ? ORCA_RELAY_SERVERS : kind === 'own' ? own : null
  const serversChange =
    target !== null &&
    (state.inUse === null ||
      state.inUse.signInUrl !== target.signInUrl.trim() ||
      state.inUse.relayUrl !== target.relayUrl.trim())
  const dirty =
    kind !== null &&
    (state.saved?.kind !== kind ||
      (kind === 'own' &&
        state.saved?.kind === 'own' &&
        (state.saved.signInUrl !== own.signInUrl.trim() ||
          state.saved.relayUrl !== own.relayUrl.trim())))

  const editOwn = (field: 'signInUrl' | 'relayUrl', value: string): void => {
    setOwn((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setSaved(null)
  }

  const save = async (): Promise<void> => {
    if (kind === null) {
      return
    }
    let choice: RelayServerChoice = { kind: 'orca' }
    if (kind === 'own') {
      const checked = checkOwnRelayServers(own.signInUrl, own.relayUrl, state.allowLoopbackHttp)
      if (!checked.ok) {
        setErrors(checked.errors)
        return
      }
      choice = checked.choice
    }
    const api = window.api.fleet?.relayServer
    if (!api) {
      return
    }
    setSaving(true)
    const signedInBefore = signedIn
    try {
      const result = await api.set(choice)
      if (result.ok) {
        setState(result.state)
        if (choice.kind === 'own') {
          setOwn({ signInUrl: choice.signInUrl, relayUrl: choice.relayUrl })
        }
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

  const errorText = (error: RelayServerAddressError | undefined): string | null =>
    error ? relayAddressErrorText(error, state.allowLoopbackHttp, t) : null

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
              'Which servers Relay signs in with and sends your phone’s traffic through. Changing it signs you out.'
            )}
      </p>
      <div
        role="radiogroup"
        aria-label={t('fleet.relayServer.title', 'Relay server')}
        aria-disabled={locked}
        className="overflow-hidden rounded-md border border-border"
      >
        <MobilePairingPathOption
          selected={kind === 'orca'}
          tabIndex={kind === 'own' ? -1 : 0}
          disabled={locked}
          positionInSet={1}
          setSize={2}
          onSelect={() => {
            setKind('orca')
            setSaved(null)
          }}
          title={ORCA_NAME}
          description={t(
            'fleet.relayServer.orcaDescription',
            '{{orca}}’s sign-in and relay servers.',
            { orca: ORCA_NAME }
          )}
        />
        <div className="border-t border-border" />
        <MobilePairingPathOption
          selected={kind === 'own'}
          tabIndex={kind === 'own' ? 0 : -1}
          disabled={locked}
          positionInSet={2}
          setSize={2}
          onSelect={() => {
            setKind('own')
            setSaved(null)
          }}
          title={t('fleet.relayServer.ownTitle', 'My server')}
          description={t(
            'fleet.relayServer.ownDescription',
            'Your own sign-in server and relay, like Forca’s relay-auth service.'
          )}
        />
        {kind === 'own' ? (
          <div className="space-y-3 border-t border-border/60 py-3 pl-10 pr-3">
            <AddressField
              id={`${fieldId}-sign-in`}
              label={t('fleet.relayServer.signInLabel', 'Sign-in server')}
              value={own.signInUrl}
              placeholder={t('fleet.relayServer.signInPlaceholder', 'https://sign-in.example.com')}
              error={errorText(errors.signInUrl)}
              disabled={locked}
              onChange={(value) => editOwn('signInUrl', value)}
            />
            <AddressField
              id={`${fieldId}-relay`}
              label={t('fleet.relayServer.relayLabel', 'Relay server')}
              value={own.relayUrl}
              placeholder={t('fleet.relayServer.relayPlaceholder', 'https://relay.example.com')}
              error={errorText(errors.relayUrl)}
              disabled={locked}
              onChange={(value) => editOwn('relayUrl', value)}
            />
          </div>
        ) : null}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p
          className="min-w-0 flex-1 text-xs text-muted-foreground"
          data-testid="relay-server-in-use"
        >
          {state.inUse
            ? `${t('fleet.relayServer.inUse', 'In use')}: ${hostOf(state.inUse.signInUrl)} · ${hostOf(state.inUse.relayUrl)}${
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
            {signedIn && serversChange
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
