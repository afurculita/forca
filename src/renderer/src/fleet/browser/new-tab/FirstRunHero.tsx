import { Pin } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslate } from '@/i18n/use-translate'
import { BrowserNewTabRow } from '@/components/browser-pane/new-tab/browser-new-tab-row'
import { newPinId, useFleetPins } from './pins-store'
import { providerName } from './project-links-line'
import type { ProjectLinks } from './project-links'
import { OrcaMascot } from '../../mascot/OrcaMascot'

const STARTER_KINDS: ReadonlySet<string> = new Set(['repository', 'pulls', 'actions'])

/** The first New Tab of a project with no history: what shows up here, and a one-click start. */
export function FirstRunHero({
  scope,
  projectName,
  projectLinks,
  importRow,
  startRow
}: {
  scope: string | null
  projectName: string
  projectLinks: ProjectLinks | null
  importRow: React.ReactNode
  /** "Start dev server" for this workspace (LOCAL-261). */
  startRow?: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const hasPins = useFleetPins((s) => s.pins.length > 0)
  const setPins = useFleetPins((s) => s.setPins)
  const starters = (projectLinks?.links ?? []).filter((link) => STARTER_KINDS.has(link.kind))
  const pinStarters = (): void => {
    if (!projectLinks) {
      return
    }
    const names: Record<string, string> = {
      repository: t('fleet.browserNewTab.link.repository', 'Repository'),
      pulls: t('fleet.browserNewTab.link.pulls', 'Pull requests'),
      actions: t('fleet.browserNewTab.link.actions', 'Actions')
    }
    setPins((list) => [
      ...list,
      ...starters.map((link) => ({
        id: newPinId(),
        name: names[link.kind] ?? link.kind,
        url: link.url,
        scope
      }))
    ])
    toast(
      t('fleet.browserNewTab.pinnedStarters', 'Pinned {{count}} pages to {{project}}', {
        count: starters.length,
        project: projectName
      })
    )
  }
  return (
    <section className="flex flex-col gap-2">
      <div className="flex flex-col items-center px-4 pt-4 pb-2 text-center">
        <OrcaMascot pose="hello" size={84} className="mb-2" />
        <p className="mb-1.5 text-base font-semibold text-foreground">
          {t('fleet.browserNewTab.firstRunTitle', 'Nothing here yet')}
        </p>
        <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">
          {t(
            'fleet.browserNewTab.firstRunHint',
            'Type an address above, or start with one of these. Dev servers, your pull request and the sites you use show up here as you work.'
          )}
        </p>
      </div>
      {importRow}
      {startRow}
      {projectLinks && starters.length > 0 && !hasPins ? (
        <BrowserNewTabRow
          icon={<Pin className="size-5 text-muted-foreground" />}
          title={t('fleet.browserNewTab.pinStartersTitle', 'Pin this project’s {{host}} pages', {
            host: providerName(projectLinks.provider)
          })}
          detail={t(
            'fleet.browserNewTab.pinStartersDetail',
            'Repository, pull requests and Actions for {{repo}}',
            {
              repo: projectLinks.repoPath
            }
          )}
          onOpen={pinStarters}
        />
      ) : null}
    </section>
  )
}
