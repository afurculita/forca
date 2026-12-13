import { useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { defaultPinName, normalizePinUrl } from './pins-model'

export type PinDraft = { name: string; url: string; everywhere: boolean }

/** Add or edit a pin: a name, an address and "show in every project". */
export function PinForm({
  initial,
  editing,
  onSave,
  onCancel
}: {
  initial: PinDraft
  editing: boolean
  onSave: (draft: PinDraft) => void
  onCancel: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [name, setName] = useState(initial.name)
  const [url, setUrl] = useState(initial.url)
  const [everywhere, setEverywhere] = useState(initial.everywhere)
  const [invalid, setInvalid] = useState(false)

  const save = (): void => {
    const normalized = normalizePinUrl(url || name)
    if (!normalized) {
      setInvalid(true)
      return
    }
    onSave({ name: name.trim() || defaultPinName(normalized), url: normalized, everywhere })
  }

  return (
    <form
      className="mt-1 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-2.5"
      onSubmit={(event) => {
        event.preventDefault()
        save()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          onCancel()
        }
      }}
    >
      <Input
        autoFocus
        aria-label={t('fleet.browserNewTab.pinName', 'Name')}
        placeholder={t('fleet.browserNewTab.pinName', 'Name')}
        value={name}
        onChange={(event) => setName(event.target.value)}
        className="min-w-0 flex-[1_1_130px]"
      />
      <Input
        aria-label={t('fleet.browserNewTab.pinAddress', 'Address')}
        aria-invalid={invalid}
        placeholder={t('fleet.browserNewTab.pinAddressPlaceholder', 'https://…')}
        value={url}
        onChange={(event) => {
          setUrl(event.target.value)
          setInvalid(false)
        }}
        className="min-w-0 flex-[1_1_130px]"
      />
      <label className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
        <Checkbox checked={everywhere} onCheckedChange={(value) => setEverywhere(value === true)} />
        {t('fleet.browserNewTab.showEverywhere', 'Show in every project')}
      </label>
      <Button type="submit" size="sm">
        {editing ? t('fleet.browserNewTab.save', 'Save') : t('fleet.browserNewTab.pin', 'Pin')}
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
        {t('fleet.browserNewTab.cancel', 'Cancel')}
      </Button>
    </form>
  )
}
