import React from 'react'
import { ArrowLeftRight } from 'lucide-react'
import { Trans } from 'react-i18next'
import { i18n } from '@/i18n/i18n'
import { useTranslate } from '@/i18n/use-translate'
import { useSpaceList } from '../space-data'
import { SidebarStyleCards } from '../settings/SidebarStyleCards'
import { SpaceColorButton } from '../settings/SpaceColorButton'
import { useWorkspacesStepPick } from './workspaces-step'

/** Forca fork: the onboarding step after Look, one project at a time or all in one list. */
export function WorkspacesStep(): React.JSX.Element {
  const t = useTranslate()
  const pick = useWorkspacesStepPick((state) => state.pick)
  const setPick = useWorkspacesStepPick((state) => state.setPick)
  const spaces = useSpaceList()
  return (
    <div data-forca-onboarding-workspaces className="space-y-6">
      <SidebarStyleCards tall value={pick} onChange={setPick} />
      {pick === 'spaces' && spaces.length > 0 ? (
        <div className="space-y-2 px-1">
          <p className="text-xs text-muted-foreground">
            {t('fleet.spaces.onboarding.colours', 'Click a project to change its colour.')}
          </p>
          <div className="flex flex-wrap gap-2">
            {spaces.map((space) => (
              <SpaceColorButton key={space.id} space={space} withName />
            ))}
          </div>
        </div>
      ) : null}
      <p className="flex items-center gap-2 px-1 text-xs text-muted-foreground">
        <ArrowLeftRight className="size-3.5 shrink-0" />
        <span>
          <Trans
            i18n={i18n}
            defaults={t(
              'fleet.spaces.onboarding.changeLater',
              'You can change this later in <em>Settings → Workspaces</em>.'
            )}
            components={{ em: <span className="font-medium text-foreground" /> }}
          />
        </span>
      </p>
    </div>
  )
}
