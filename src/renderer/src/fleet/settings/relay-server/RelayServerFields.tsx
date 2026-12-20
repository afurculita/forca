import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useTranslate } from '@/i18n/use-translate'
import type {
  RelayServerAddressError,
  RelayServerField,
  RelayServerFieldErrors
} from '../../../../../shared/fleet/relay-server'
import type { RelayServerDraft } from './relay-server-draft'
import { relayAddressErrorText } from './relay-server-copy'

// Forca fork: the address fields under "My server" and "Orca sign-in, my relay".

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

export function RelayServerFields({
  idPrefix,
  kind,
  draft,
  errors,
  allowLoopbackHttp,
  disabled,
  onChange
}: {
  idPrefix: string
  kind: 'own' | 'orca-sign-in'
  draft: RelayServerDraft
  errors: RelayServerFieldErrors
  allowLoopbackHttp: boolean
  disabled: boolean
  onChange: (field: RelayServerField, value: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const errorText = (error: RelayServerAddressError | undefined): string | null =>
    error ? relayAddressErrorText(error, allowLoopbackHttp, t) : null
  const relayField = (
    <AddressField
      id={`${idPrefix}-relay`}
      label={t('fleet.relayServer.relayLabel', 'Relay server')}
      value={draft.relayUrl}
      placeholder={t('fleet.relayServer.relayPlaceholder', 'https://relay.example.com')}
      error={errorText(errors.relayUrl)}
      disabled={disabled}
      onChange={(value) => onChange('relayUrl', value)}
    />
  )
  return (
    <div className="space-y-3 border-t border-border/60 py-3 pl-10 pr-3">
      {kind === 'own' ? (
        <>
          <AddressField
            id={`${idPrefix}-sign-in`}
            label={t('fleet.relayServer.signInLabel', 'Sign-in server')}
            value={draft.signInUrl}
            placeholder={t('fleet.relayServer.signInPlaceholder', 'https://sign-in.example.com')}
            error={errorText(errors.signInUrl)}
            disabled={disabled}
            onChange={(value) => onChange('signInUrl', value)}
          />
          {relayField}
        </>
      ) : (
        <>
          {relayField}
          <AddressField
            id={`${idPrefix}-token`}
            label={t('fleet.relayServer.tokenLabel', 'Token service')}
            value={draft.tokenUrl}
            placeholder={t('fleet.relayServer.tokenPlaceholder', 'https://tokens.example.com')}
            error={errorText(errors.tokenUrl)}
            disabled={disabled}
            onChange={(value) => onChange('tokenUrl', value)}
          />
        </>
      )}
    </div>
  )
}
