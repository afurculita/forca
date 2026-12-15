import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import type { BrowserSessionProfile } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../../shared/execution-host/execution-host'
import {
  DEFAULT_CONTAINER_LOOKS,
  normalizeContainerLook,
  type ForcaContainerView
} from '../../../../../shared/fleet/browser-containers'
import { LookDot } from '../profiles/ProfileDot'
import { ProfileLookEditor, type ProfileLookDraft } from '../profiles/ProfileLookEditor'
import { clearContainerData, createContainer, deleteContainer } from './container-actions'
import {
  CONTAINER_INDICATORS,
  type ContainerIndicator,
  refreshContainers,
  useContainersOf,
  useForcaContainers
} from './container-store'

/** True when this Settings row is one of this computer's profiles, not a paired host's. */
export function useIsLocalProfileRow(profile: BrowserSessionProfile): boolean {
  const hostOverride = useAppStoreKey('browserSessionHostIdOverride')
  const isLocal = useAppStoreKey('browserSessionProfilesByHostId', (byId) =>
    (byId[LOCAL_EXECUTION_HOST_ID] ?? []).some(
      (entry) => entry.id === profile.id && entry.partition === profile.partition
    )
  )
  return (
    isLocal &&
    (hostOverride === null || hostOverride === LOCAL_EXECUTION_HOST_ID) &&
    Boolean(window.api.fleet?.browserContainers)
  )
}

function LookForm({
  initial,
  idPrefix,
  submitLabel,
  onSubmit,
  onCancel
}: {
  initial: ProfileLookDraft
  idPrefix: string
  submitLabel: string
  onSubmit: (draft: ProfileLookDraft) => Promise<void>
  onCancel: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [draft, setDraft] = useState(initial)
  const [busy, setBusy] = useState(false)
  const valid = normalizeContainerLook({ ...draft, icon: draft.emoji }) !== null
  return (
    <div className="flex flex-col gap-3 rounded-md border border-border/70 p-3">
      <ProfileLookEditor draft={draft} onChange={setDraft} autoFocusName idPrefix={idPrefix} />
      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          disabled={!valid || busy}
          onClick={() => {
            setBusy(true)
            void onSubmit(draft).finally(() => setBusy(false))
          }}
        >
          {submitLabel}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          {t('fleet.browserContainers.cancel', 'Cancel')}
        </Button>
      </div>
    </div>
  )
}

type RowMode = 'edit' | 'clear' | 'delete' | null

function ContainerRow({ container }: { container: ForcaContainerView }): React.JSX.Element {
  const t = useTranslate()
  const [mode, setMode] = useState<RowMode>(null)
  const [busy, setBusy] = useState(false)
  const toggle = (next: RowMode): void => setMode((current) => (current === next ? null : next))
  const run = async (action: () => Promise<boolean>): Promise<void> => {
    setBusy(true)
    const ok = await action()
    setBusy(false)
    if (ok) {
      setMode(null)
    }
  }
  return (
    <li className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <LookDot look={{ color: container.color, emoji: container.icon }} size="md" />
        <span className="min-w-0 flex-1 truncate text-sm">{container.name}</span>
        <Button type="button" variant="ghost-muted" size="xs" onClick={() => toggle('edit')}>
          {t('fleet.browserContainers.edit', 'Edit')}
        </Button>
        <Button type="button" variant="ghost-muted" size="xs" onClick={() => toggle('clear')}>
          {t('fleet.browserContainers.clearDataEllipsis', 'Clear data…')}
        </Button>
        <Button
          type="button"
          variant="ghost-muted-destructive"
          size="xs"
          onClick={() => toggle('delete')}
        >
          {t('fleet.browserContainers.delete', 'Delete')}
        </Button>
      </div>
      {mode === 'edit' ? (
        <LookForm
          initial={{ name: container.name, color: container.color, emoji: container.icon }}
          idPrefix={`forca-container-${container.id}`}
          submitLabel={t('fleet.browserContainers.save', 'Save')}
          onCancel={() => setMode(null)}
          onSubmit={async (draft) => {
            const ok = await window.api.fleet?.browserContainers.update(container.id, {
              name: draft.name,
              color: draft.color,
              icon: draft.emoji
            })
            await refreshContainers()
            if (ok) {
              setMode(null)
            }
          }}
        />
      ) : null}
      {mode === 'clear' || mode === 'delete' ? (
        <div className="flex flex-col gap-2 rounded-md border border-border/70 p-3 text-sm">
          <p className="text-muted-foreground">
            {mode === 'clear'
              ? t(
                  'fleet.browserContainers.clearExplain',
                  'Sign out of every site in {{name}} and delete its cookies, site storage and cache. Its open tabs reload.',
                  { name: container.name }
                )
              : t(
                  'fleet.browserContainers.deleteExplain',
                  'Delete {{name}} and all its site data. Its open tabs move back to the profile and reload.',
                  { name: container.name }
                )}
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="destructive"
              disabled={busy}
              onClick={() =>
                void run(() =>
                  mode === 'clear' ? clearContainerData(container) : deleteContainer(container)
                )
              }
            >
              {mode === 'clear'
                ? t('fleet.browserContainers.clearData', 'Clear data')
                : t('fleet.browserContainers.deleteContainer', 'Delete container')}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setMode(null)}>
              {t('fleet.browserContainers.cancel', 'Cancel')}
            </Button>
          </div>
        </div>
      ) : null}
    </li>
  )
}

/** Settings row panel: this profile's containers, each its own cookie jar. */
export function ContainersPanel({
  profile
}: {
  profile: BrowserSessionProfile
}): React.JSX.Element {
  const t = useTranslate()
  const indicatorLabels: Record<ContainerIndicator, string> = {
    line: t('fleet.browserContainers.indicatorLine', 'Line'),
    tint: t('fleet.browserContainers.indicatorTint', 'Tint'),
    dot: t('fleet.browserContainers.indicatorDot', 'Dot')
  }
  const containers = useContainersOf(profile.id)
  const indicator = useForcaContainers((state) => state.indicator)
  const setIndicator = useForcaContainers((state) => state.setIndicator)
  const [adding, setAdding] = useState(false)
  const [busy, setBusy] = useState(false)
  const addDefaults = async (): Promise<void> => {
    setBusy(true)
    for (const look of DEFAULT_CONTAINER_LOOKS) {
      await createContainer(profile.id, look)
    }
    setBusy(false)
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-muted-foreground">
        {t(
          'fleet.browserContainers.explain',
          'Each container keeps its own sign-ins, cookies and site storage, apart from this profile and from the other containers. Right-click a browser tab to open or move it into one.'
        )}
      </p>
      {containers.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {containers.map((container) => (
            <ContainerRow key={container.id} container={container} />
          ))}
        </ul>
      ) : null}
      {adding ? (
        <LookForm
          initial={{ name: '', color: DEFAULT_CONTAINER_LOOKS[0].color, emoji: '' }}
          idPrefix={`forca-new-container-${profile.id}`}
          submitLabel={t('fleet.browserContainers.add', 'Add')}
          onCancel={() => setAdding(false)}
          onSubmit={async (draft) => {
            const made = await createContainer(profile.id, {
              name: draft.name,
              color: draft.color,
              icon: draft.emoji
            })
            if (made) {
              setAdding(false)
            }
          }}
        />
      ) : (
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => setAdding(true)}>
            {t('fleet.browserContainers.addContainer', 'Add container')}
          </Button>
          {containers.length === 0 ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => void addDefaults()}
            >
              {t('fleet.browserContainers.addDefaults', 'Add Personal, Work, Banking and Shopping')}
            </Button>
          ) : null}
        </div>
      )}
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span>{t('fleet.browserContainers.indicator', 'Tab color shows as')}</span>
        {CONTAINER_INDICATORS.map((option) => (
          <Button
            key={option}
            type="button"
            size="xs"
            variant={indicator === option ? 'secondary' : 'ghost-muted'}
            aria-pressed={indicator === option}
            onClick={() => setIndicator(option)}
          >
            {indicatorLabels[option]}
          </Button>
        ))}
      </div>
    </div>
  )
}
