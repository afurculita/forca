// Forca fork (fleet/plans/link-routing-next.md, step 4): the Links page. One scrolling list with
// sticky, foldable sections: a box to try a link, what needs you, recent links, each space with
// what Forca knows and its rules, and rules that send links outside Forca.
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { RailPage } from '@/components/rail-page/RailPage'
import { RailPageHeader } from '@/components/rail-page/RailPageHeader'
import { useTranslate } from '@/i18n/use-translate'
import { useSpaceCatalog, useSpaceList } from '../../spaces/space-data'
import { useArcOffer } from '../arc-offer'
import { useLinkRouting } from '../link-routing-store'
import { ArcImportDialog } from '../settings/ArcImportDialog'
import { AddRuleForm } from '../settings/AddRuleForm'
import { TryLinkBox } from '../settings/TryLinkBox'
import { UnsortedRow } from '../UnsortedLinks'
import { ArcOfferRow } from './ArcOfferRow'
import { closeLinksPage } from './links-page-open'
import { useClosePageHere } from '../../forca-url/page-tab/page-tab-context'
import { groupRules, hiddenRules } from './links-page-model'
import { LinksPageSection } from './LinksPageSection'
import { LinksRecent, placeBook } from './LinksRecent'
import { LinksRuleRow } from './LinksRuleRow'
import { LinksSpaceRules } from './LinksSpaceRules'

function NeedsYou({
  broken,
  onImportArc
}: {
  broken: ReturnType<typeof groupRules>['broken']
  onImportArc: () => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const unsorted = useLinkRouting((state) => state.unsorted)
  const arcOffered = useArcOffer((state) => state.status === 'offered')
  const count = unsorted.length + broken.length + (arcOffered ? 1 : 0)
  if (count === 0) {
    return null
  }
  return (
    <LinksPageSection
      id="needs-you"
      title={t('fleet.linkRouting.page.needsYou', 'Needs you')}
      count={count}
    >
      <ArcOfferRow onImport={onImportArc} />
      {unsorted.map((link) => (
        <UnsortedRow key={link.id} link={link} />
      ))}
      {broken.length > 0 ? (
        <ul>
          {broken.map((rule) => (
            <LinksRuleRow
              key={rule.id}
              rule={rule}
              hiddenBy={null}
              note={t(
                'fleet.linkRouting.page.spaceGone',
                'Its space is gone. Pick where these links go now.'
              )}
            />
          ))}
        </ul>
      ) : null}
    </LinksPageSection>
  )
}

export default function LinksPage(): React.JSX.Element {
  const t = useTranslate()
  const closeHere = useClosePageHere(closeLinksPage)
  const rules = useLinkRouting((state) => state.rules)
  const spaces = useSpaceList()
  const catalog = useSpaceCatalog()
  const [arcOpen, setArcOpen] = useState(false)
  const groups = useMemo(
    () => groupRules(rules, new Set(spaces.map((space) => space.id))),
    [rules, spaces]
  )
  const hidden = useMemo(() => hiddenRules(rules), [rules])
  const book = useMemo(() => placeBook(catalog, spaces), [catalog, spaces])
  return (
    <RailPage as="main" className="outline-none" data-testid="fleet-links-page">
      <RailPageHeader
        title={t('fleet.linkRouting.page.title', 'Links')}
        actions={
          <Button type="button" variant="outline" size="sm" onClick={() => setArcOpen(true)}>
            {t('fleet.linkRouting.arc.open', 'Import from Arc…')}
          </Button>
        }
        close={{
          label: t('fleet.linkRouting.page.close', 'Close'),
          tooltip: t('fleet.linkRouting.page.close', 'Close'),
          onClose: closeHere
        }}
      />
      <ArcImportDialog open={arcOpen} onOpenChange={setArcOpen} />
      <div className="scrollbar-sleek min-h-0 flex-1 overflow-y-auto border-t border-border px-7 pt-5 pb-10">
        <div className="max-w-4xl">
          <TryLinkBox />
          <div className="pt-4">
            <NeedsYou broken={groups.broken} onImportArc={() => setArcOpen(true)} />
            <LinksPageSection id="recent" title={t('fleet.linkRouting.page.recent', 'Recent')}>
              <LinksRecent book={book} />
            </LinksPageSection>
            {spaces.map((space) => {
              const spaceRules = groups.bySpace.get(space.id) ?? []
              return (
                <LinksPageSection
                  key={space.id}
                  id={`space-${space.id}`}
                  title={space.name}
                  count={spaceRules.length}
                  color={space.color}
                  startOpen={spaceRules.length > 0}
                >
                  <LinksSpaceRules
                    spaceId={space.id}
                    isRepo={!catalog.folderGroups.includes(space.id)}
                    workspaceIds={(catalog.bySpace.get(space.id) ?? []).map((entry) => entry.id)}
                    rules={spaceRules}
                    hidden={hidden}
                  />
                </LinksPageSection>
              )
            })}
            <LinksPageSection
              id="outside"
              title={t('fleet.linkRouting.page.outside', 'Outside Forca')}
              count={groups.outside.length}
              startOpen={groups.outside.length > 0}
            >
              <p className="py-1 text-[13px] text-muted-foreground">
                {t(
                  'fleet.linkRouting.page.outsideWhat',
                  'Rules that keep a link on screen, or send it to the link window or your other browser.'
                )}
              </p>
              {groups.outside.length > 0 ? (
                <ul>
                  {groups.outside.map((rule) => (
                    <LinksRuleRow
                      key={rule.id}
                      rule={rule}
                      hiddenBy={hidden.get(rule.id) ?? null}
                    />
                  ))}
                </ul>
              ) : null}
              <AddRuleForm />
            </LinksPageSection>
          </div>
        </div>
      </div>
    </RailPage>
  )
}
