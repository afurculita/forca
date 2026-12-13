export function TrackerRow({
  title,
  description,
  children
}: {
  title: string
  description: string
  children?: React.ReactNode
}): React.JSX.Element {
  return (
    <div data-settings-row="" className="space-y-3 py-4">
      <div>
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  )
}
