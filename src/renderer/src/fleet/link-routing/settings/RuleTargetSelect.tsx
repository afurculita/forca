import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { useTranslate } from '@/i18n/use-translate'
import { useSpaceList } from '../../spaces/space-data'
import { SKIP } from './rule-target'

/** Where a rule sends links: a space, the screen, the link window, or the system browser. */
export function RuleTargetSelect({
  value,
  onChange,
  allowSkip = false,
  ariaLabel
}: {
  value: string
  onChange: (value: string) => void
  /** The Arc import's "Don't import" choice. */
  allowSkip?: boolean
  ariaLabel: string
}): React.JSX.Element {
  const t = useTranslate()
  const spaces = useSpaceList()
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger size="sm" className="w-56" aria-label={ariaLabel}>
        <SelectValue placeholder={t('fleet.linkRouting.target.pick', 'Pick a place')} />
      </SelectTrigger>
      <SelectContent>
        {allowSkip ? (
          <>
            <SelectItem value={SKIP}>
              {t('fleet.linkRouting.target.skip', "Don't import")}
            </SelectItem>
            <SelectSeparator />
          </>
        ) : null}
        {spaces.map((space) => (
          <SelectItem key={space.id} value={`space:${space.id}`}>
            <span className="flex items-center gap-2">
              <span
                aria-hidden
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: space.color }}
              />
              {space.name}
            </span>
          </SelectItem>
        ))}
        <SelectSeparator />
        <SelectItem value="on-screen">
          {t('fleet.linkRouting.target.onScreen', 'Workspace on screen')}
        </SelectItem>
        <SelectItem value="link-window">
          {t('fleet.linkRouting.target.linkWindow', 'Link window')}
        </SelectItem>
        <SelectItem value="system-browser">
          {t('fleet.linkRouting.target.systemBrowser', 'System browser')}
        </SelectItem>
      </SelectContent>
    </Select>
  )
}
