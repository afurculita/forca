import { useMemo, useState } from 'react'
import { Globe, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { FleetNewTabSection, FOCUS_RING } from './new-tab-ui'
import { openUrlInSplit } from './new-tab-open'
import { PinForm, type PinDraft } from './PinForm'
import { PinTile } from './PinTile'
import { ProjectLinksLine } from './project-links-line'
import type { ProjectLinks } from './project-links'
import { movePin, removePin, restorePin, shiftPin, updatePin, visiblePins } from './pins-model'
import { newPinId, useFleetPins } from './pins-store'

type FormState = { pinId: string | null; draft: PinDraft } | null

export function PinnedSection({
  worktreeId,
  scope,
  projectName,
  projectLinks,
  showProjectLinks,
  branch,
  faviconFor,
  onOpenUrl
}: {
  worktreeId: string
  /** Null when this page has no project: every new pin then shows everywhere. */
  scope: string | null
  projectName: string
  projectLinks: ProjectLinks | null
  showProjectLinks: boolean
  branch: string | null
  faviconFor: (url: string) => string | null
  onOpenUrl: (url: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const allPins = useFleetPins((s) => s.pins)
  const setPins = useFleetPins((s) => s.setPins)
  const pins = useMemo(() => visiblePins(allPins, scope), [allPins, scope])
  const [form, setForm] = useState<FormState>(null)
  const [dragId, setDragId] = useState<string | null>(null)

  const undoable = (message: string): void => {
    const before = useFleetPins.getState().pins
    toast(message, {
      action: { label: t('fleet.browserNewTab.undo', 'Undo'), onClick: () => setPins(() => before) }
    })
  }

  const save = (draft: PinDraft): void => {
    const pinScope = draft.everywhere ? null : scope
    if (form?.pinId) {
      const id = form.pinId
      setPins((list) => updatePin(list, id, { name: draft.name, url: draft.url, scope: pinScope }))
    } else {
      setPins((list) => [
        ...list,
        { id: newPinId(), name: draft.name, url: draft.url, scope: pinScope }
      ])
      toast(
        pinScope === null
          ? t('fleet.browserNewTab.pinnedEverywhere', 'Pinned “{{name}}” in every project', {
              name: draft.name
            })
          : t('fleet.browserNewTab.pinnedHere', 'Pinned “{{name}}” to {{project}}', {
              name: draft.name,
              project: projectName
            })
      )
    }
    setForm(null)
  }

  const dragProps = (id: string): React.HTMLAttributes<HTMLDivElement> => ({
    draggable: true,
    onDragStart: (event) => {
      event.dataTransfer.effectAllowed = 'move'
      setDragId(id)
    },
    onDragEnd: () => setDragId(null),
    onDragOver: (event) => {
      if (dragId && dragId !== id) {
        event.preventDefault()
      }
    },
    onDrop: (event) => {
      event.preventDefault()
      const rect = event.currentTarget.getBoundingClientRect()
      const place = event.clientX < rect.left + rect.width / 2 ? 'before' : 'after'
      if (dragId) {
        setPins((list) => movePin(list, dragId, id, place))
      }
      setDragId(null)
    }
  })

  const anyEverywhere = pins.some((pin) => pin.scope === null)
  return (
    <FleetNewTabSection
      label={t('fleet.browserNewTab.pinned', 'Pinned')}
      detail={projectName}
      trailing={
        anyEverywhere ? (
          <>
            <Globe className="size-3" aria-hidden />
            {t('fleet.browserNewTab.inEveryProject', 'in every project')}
          </>
        ) : null
      }
    >
      <div className="grid grid-cols-2 gap-1 @md:grid-cols-[repeat(auto-fill,minmax(150px,1fr))]">
        {pins.map((pin, index) => (
          <PinTile
            key={pin.id}
            pin={pin}
            faviconUrl={faviconFor(pin.url)}
            canMoveLeft={index > 0}
            canMoveRight={index < pins.length - 1}
            dragProps={dragProps(pin.id)}
            actions={{
              open: () => onOpenUrl(pin.url),
              openInSplit: () => openUrlInSplit(worktreeId, pin.url),
              edit: () =>
                setForm({
                  pinId: pin.id,
                  draft: { name: pin.name, url: pin.url, everywhere: pin.scope === null }
                }),
              toggleEverywhere: () => {
                const everywhere = pin.scope !== null
                setPins((list) => updatePin(list, pin.id, { scope: everywhere ? null : scope }))
                undoable(
                  everywhere
                    ? t(
                        'fleet.browserNewTab.nowEverywhere',
                        '“{{name}}” now shows in every project',
                        {
                          name: pin.name
                        }
                      )
                    : t('fleet.browserNewTab.nowHere', '“{{name}}” now shows only in {{project}}', {
                        name: pin.name,
                        project: projectName
                      })
                )
              },
              shift: (delta) => setPins((list) => shiftPin(list, scope, pin.id, delta)),
              unpin: () => {
                const result = removePin(useFleetPins.getState().pins, pin.id)
                setPins(() => result.pins)
                const { removed, index: at } = result
                if (removed) {
                  toast(
                    t('fleet.browserNewTab.unpinned', 'Unpinned “{{name}}”', { name: pin.name }),
                    {
                      action: {
                        label: t('fleet.browserNewTab.undo', 'Undo'),
                        onClick: () => setPins((list) => restorePin(list, removed, at))
                      }
                    }
                  )
                }
              }
            }}
          />
        ))}
        <button
          type="button"
          aria-expanded={form !== null && form.pinId === null}
          onClick={() =>
            setForm((open) =>
              open
                ? null
                : { pinId: null, draft: { name: '', url: '', everywhere: scope === null } }
            )
          }
          className={cn(
            'flex min-w-0 items-center gap-2.5 rounded-[10px] border border-dashed border-border py-2 pr-3 pl-2.5 text-left text-sm text-muted-foreground hover:bg-accent hover:text-foreground',
            FOCUS_RING
          )}
        >
          <Plus className="size-4 shrink-0" />
          <span className="truncate">{t('fleet.browserNewTab.addPin', 'Add a pin')}</span>
        </button>
      </div>
      {form ? (
        <PinForm
          key={form.pinId ?? 'new'}
          initial={form.draft}
          editing={form.pinId !== null}
          onSave={save}
          onCancel={() => setForm(null)}
        />
      ) : null}
      {projectLinks && showProjectLinks ? (
        <ProjectLinksLine links={projectLinks} branch={branch} onOpenUrl={onOpenUrl} />
      ) : null}
    </FleetNewTabSection>
  )
}
