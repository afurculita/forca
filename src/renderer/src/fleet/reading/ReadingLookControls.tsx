// Forca fork: the small controls of the reading view's "Aa" menu and the site theme menu
// (fleet/plans/reading-mode.md, fleet/plans/site-themes.md): a labelled row and a segmented pick.
import { cn } from '@/lib/class-names'

export function Row({
  label,
  children
}: {
  label: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-xs text-muted-foreground">{label}</span>
      {children}
    </div>
  )
}

export function Segments<T extends string>({
  name,
  value,
  options,
  onChange,
  fill = false,
  grid = false,
  marked
}: {
  name: string
  value: T
  options: { value: T; label: string; style?: React.CSSProperties }[]
  onChange: (value: T) => void
  /** Spread the options over the whole row. */
  fill?: boolean
  /** Three to a row, for a long list. */
  grid?: boolean
  /** An option shown as in use without being picked (the shape "Auto" chose): dotted underline. */
  marked?: T
}): React.JSX.Element {
  return (
    <div
      className={cn(
        'rounded-md bg-accent p-0.5',
        grid ? 'grid grid-cols-3 gap-0.5' : 'flex',
        fill && 'w-full'
      )}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          data-reading-look={`${name}-${option.value}`}
          aria-pressed={value === option.value}
          data-reading-look-marked={
            marked === option.value && value !== option.value ? '' : undefined
          }
          onClick={() => onChange(option.value)}
          style={option.style}
          className={cn(
            'rounded py-0.5 text-xs',
            fill ? 'flex-1 px-1' : 'px-2',
            value === option.value
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground',
            marked === option.value &&
              value !== option.value &&
              'text-foreground underline decoration-dotted underline-offset-2'
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export const ICON_BUTTON =
  'flex size-6 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-40'
