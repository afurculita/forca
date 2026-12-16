import type { ForcaContainerView } from '../../../../../shared/fleet/browser-containers'
import { LookDot } from '../profiles/ProfileDot'
import { useTranslate } from '@/i18n/use-translate'
import { useForcaContainers } from './container-store'

/** A container tab's color in the strip: a line under it, a tint over it, or a dot by its title. */
export function ContainerTabIndicator({
  container
}: {
  container: ForcaContainerView
}): React.JSX.Element {
  const indicator = useForcaContainers((state) => state.indicator)
  const t = useTranslate()
  const label = (
    <span className="sr-only">
      {t('fleet.browserContainers.tabLabel', 'In container {{name}}', { name: container.name })}
    </span>
  )
  if (indicator === 'dot') {
    return (
      <span
        data-forca-container-indicator="dot"
        className="mr-1 flex shrink-0 items-center"
        title={t('fleet.browserContainers.tabTitle', 'Container: {{name}}', {
          name: container.name
        })}
      >
        <LookDot look={{ color: container.color, emoji: container.icon }} size="sm" />
        {label}
      </span>
    )
  }
  return (
    <>
      <span
        aria-hidden="true"
        data-forca-container-indicator={indicator}
        className={
          indicator === 'tint'
            ? 'pointer-events-none absolute inset-0 rounded-[inherit] opacity-[0.14]'
            : 'pointer-events-none absolute inset-x-2 bottom-0 h-0.5 rounded-full'
        }
        style={{ backgroundColor: container.color }}
      />
      {label}
    </>
  )
}
