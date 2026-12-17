import { useEffect, useMemo, useState } from 'react'
import type React from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/class-names'
import {
  DEFAULT_FORCA_ICON_DESIGN,
  FORCA_ICON_CUSTOM_PALETTE,
  FORCA_ICON_MARKS,
  FORCA_ICON_MATERIALS,
  FORCA_ICON_PALETTES,
  type ForcaIconApi,
  type ForcaIconColors,
  type ForcaIconDesign
} from '../../../../shared/fleet/forca-icon'
import { forcaIconDataUrl, renderForcaIconPng } from './render-forca-icon-png'

type ForcaIconDesignerProps = {
  api: ForcaIconApi
  /** The custom icon is the active one, so an unchanged design has nothing to apply. */
  isActive: boolean
  onApplied: () => void
}

const COLOR_FIELDS: { key: keyof ForcaIconColors; label: string }[] = [
  { key: 'a', label: 'Background' },
  { key: 'b', label: 'Blend' },
  { key: 'fg', label: 'Shape' },
  { key: 'acc', label: 'Accent' }
]

const sameDesign = (left: ForcaIconDesign, right: ForcaIconDesign | null): boolean =>
  right !== null && JSON.stringify(left) === JSON.stringify(right)

/** Runs the work with the busy flag on; module level because React Compiler skips try/finally. */
async function whileBusy(
  setBusy: (busy: boolean) => void,
  work: () => Promise<void>
): Promise<void> {
  setBusy(true)
  try {
    await work()
  } finally {
    setBusy(false)
  }
}

function OptionLabel({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="text-2xs font-semibold tracking-wider text-muted-foreground uppercase">
      {children}
    </div>
  )
}

export function ForcaIconDesigner({
  api,
  isActive,
  onApplied
}: ForcaIconDesignerProps): React.JSX.Element {
  const [design, setDesign] = useState<ForcaIconDesign>(DEFAULT_FORCA_ICON_DESIGN)
  const [saved, setSaved] = useState<ForcaIconDesign | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    void api
      .getDesign()
      .then((stored) => {
        if (!cancelled) {
          setDesign(stored)
          setSaved(stored)
        }
      })
      .catch((error: unknown) => console.warn('[forca-icon] failed to read design:', error))
    return () => {
      cancelled = true
    }
  }, [api])

  const previewUrl = useMemo(() => forcaIconDataUrl(design, 'tile', 'pv'), [design])
  const { mark, colors } = design
  // Each style tile shows the current mark and colors, so picking a style is a visual choice.
  const materialPreviews = useMemo(
    () =>
      FORCA_ICON_MATERIALS.map((option) => ({
        ...option,
        url: forcaIconDataUrl(
          { ...DEFAULT_FORCA_ICON_DESIGN, mark, colors, material: option.id },
          'tile',
          `m${option.id}`
        )
      })),
    [mark, colors]
  )
  const { material } = design
  // Each palette preset shows the current mark and style in its colors, with its name.
  const palettePreviews = useMemo(
    () =>
      FORCA_ICON_PALETTES.map((option) => ({
        id: option.id,
        label: option.label,
        colors: option.colors,
        url: forcaIconDataUrl(
          { mark, material, palette: option.id, colors: { ...option.colors } },
          'tile',
          `p${option.id}`
        )
      })),
    [mark, material]
  )

  const update = (patch: Partial<ForcaIconDesign>): void =>
    setDesign((current) => ({ ...current, ...patch }))
  const setColor = (key: keyof ForcaIconColors, value: string): void =>
    setDesign((current) => ({
      ...current,
      palette: FORCA_ICON_CUSTOM_PALETTE,
      colors: { ...current.colors, [key]: value.toUpperCase() }
    }))

  const apply = (): Promise<void> =>
    whileBusy(setBusy, async () => {
      try {
        const result = await api.apply(design, await renderForcaIconPng(design))
        if (!result.ok) {
          toast.error(result.message)
          return
        }
        setSaved(design)
        onApplied()
        toast.success('App icon updated')
      } catch (error) {
        console.warn('[forca-icon] failed to apply icon:', error)
        toast.error('Could not make the app icon.')
      }
    })

  const canApply = !busy && (!isActive || !sameDesign(design, saved))

  return (
    <div className="flex w-full flex-col gap-4 border-t border-border pt-4">
      <div className="flex items-center gap-4">
        <img src={previewUrl} alt="Forca icon preview" className="size-24 shrink-0" />
        <div className="flex min-w-0 flex-col gap-1">
          <div className="text-sm font-medium">Forca icon</div>
          <p className="text-settings-detail text-muted-foreground">
            Pick a style and colors, then use it as the app icon in the Dock and window switcher.
          </p>
          <div className="mt-1 flex items-center gap-2">
            <Button size="sm" disabled={!canApply} onClick={() => void apply()}>
              {busy ? 'Applying…' : 'Use this icon'}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={sameDesign(design, DEFAULT_FORCA_ICON_DESIGN)}
              onClick={() => setDesign(DEFAULT_FORCA_ICON_DESIGN)}
            >
              Reset
            </Button>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <OptionLabel>Style</OptionLabel>
        <div className="grid grid-cols-5 gap-1.5">
          {materialPreviews.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={design.material === option.id}
              onClick={() => update({ material: option.id })}
              className={cn(
                'flex cursor-pointer flex-col items-center gap-1 rounded-md p-1.5 text-2xs text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring',
                design.material === option.id && 'bg-accent text-foreground ring-1 ring-ring'
              )}
            >
              <img src={option.url} alt="" className="size-12" />
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <OptionLabel>Mark</OptionLabel>
        <div className="flex gap-1.5">
          {FORCA_ICON_MARKS.map((option) => (
            <Button
              key={option.id}
              size="sm"
              variant={design.mark === option.id ? 'secondary' : 'ghost'}
              aria-pressed={design.mark === option.id}
              onClick={() => update({ mark: option.id })}
            >
              {option.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <OptionLabel>Colors</OptionLabel>
        <div className="grid grid-cols-5 gap-1.5">
          {palettePreviews.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={design.palette === option.id}
              onClick={() => update({ palette: option.id, colors: { ...option.colors } })}
              className={cn(
                'flex cursor-pointer flex-col items-center gap-1 rounded-md p-1.5 text-2xs text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring',
                design.palette === option.id && 'bg-accent text-foreground ring-1 ring-ring'
              )}
            >
              <img src={option.url} alt="" className="size-12" />
              {option.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {COLOR_FIELDS.map((field) => (
            <label
              key={field.key}
              className="flex items-center gap-1.5 text-settings-detail text-muted-foreground"
            >
              <input
                type="color"
                value={design.colors[field.key]}
                onChange={(event) => setColor(field.key, event.target.value)}
                className="h-6 w-8 cursor-pointer rounded border border-border bg-transparent p-0.5"
              />
              {field.label}
            </label>
          ))}
        </div>
      </div>
    </div>
  )
}
