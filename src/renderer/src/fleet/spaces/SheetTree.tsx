import React, { useMemo } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { useSpaces } from './spaces-store'
import { useSpaceCatalog, type SpaceInfo } from './space-data'
import { useLineage } from './SpaceLineageSection'
import { spaceParents, spaceTreeSections } from './space-lineage'
import { workspaceOrder } from './space-workspaces'
import type { SheetView } from './spaces-model'

export type CardSection = { key: string; name: string; spaces: SpaceInfo[]; recent: boolean }

type Translate = ReturnType<typeof useTranslate>

/**
 * The All sheet's tree: projects nested by their child workspaces. `treeView` is on when the
 * person picked Tree and some workspace has child workspaces in another project.
 */
export function useSheetTree(spaceIds: readonly string[]): {
  view: SheetView
  hasTree: boolean
  treeView: boolean
  tree: ReturnType<typeof spaceTreeSections>
} {
  const view = useSpaces((state) => state.sheetView)
  const lineage = useLineage()
  const catalog = useSpaceCatalog()
  const tree = useMemo(
    () =>
      spaceTreeSections(
        spaceIds,
        spaceParents(
          spaceIds,
          (id) => workspaceOrder(catalog.bySpace.get(id) ?? []).map((workspace) => workspace.id),
          (id) => lineage.parentById.get(id),
          (id) => catalog.spaceOf.get(id)
        )
      ),
    [spaceIds, catalog, lineage]
  )
  const hasTree = tree.sections.length > 0
  return { view, hasTree, treeView: hasTree && view === 'tree', tree }
}

/** One card section per project group, in the groups' order. */
export function groupCardSections(
  groups: readonly { id: string; name: string; projects: readonly { id: string }[] }[],
  kept: (ids: readonly string[]) => SpaceInfo[]
): CardSection[] {
  return groups.flatMap((group) => {
    const spaces = kept(group.projects.map((project) => project.id))
    return spaces.length > 0
      ? [{ key: `g:${group.id}`, name: group.name, spaces, recent: false }]
      : []
  })
}

/** One card section per parent, named by its path from the top, then the projects in no tree. */
export function treeCardSections(
  tree: ReturnType<typeof spaceTreeSections>,
  kept: (ids: readonly string[]) => SpaceInfo[],
  nameOf: (id: string) => string,
  t: Translate
): CardSection[] {
  const sections: CardSection[] = []
  for (const section of tree.sections) {
    const spaces = kept(section.spaces)
    if (spaces.length > 0) {
      sections.push({
        key: `t:${section.key}`,
        name:
          section.path.length === 0
            ? t('fleet.spaces.sheet.treeTop', 'Top')
            : section.path.map(nameOf).join(' › '),
        spaces,
        recent: false
      })
    }
  }
  const loose = kept(tree.loose)
  if (loose.length > 0) {
    sections.push({
      key: 't:loose',
      name: t('fleet.spaces.sheet.treeLoose', 'Not in a tree'),
      spaces: loose,
      recent: false
    })
  }
  return sections
}

/** "Groups | Tree": how the sheet lists projects. Saved with the spaces settings. */
export function SheetViewSwitch({
  view,
  onPick
}: {
  view: SheetView
  onPick: () => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <div
      role="group"
      aria-label={t('fleet.spaces.sheet.view', 'List by')}
      className="flex items-center rounded-full border border-border/70 p-0.5"
    >
      {(['groups', 'tree'] as const).map((id) => (
        <button
          key={id}
          type="button"
          aria-pressed={view === id}
          data-forca-space-sheet-view={id}
          onClick={() => {
            useSpaces.getState().setSheetView(id)
            onPick()
          }}
          className={cn(
            'flex h-6 items-center rounded-full px-2.5 text-[12px] whitespace-nowrap transition-colors',
            view === id
              ? 'bg-accent text-foreground'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          {id === 'groups'
            ? t('fleet.spaces.sheet.viewGroups', 'Groups')
            : t('fleet.spaces.sheet.viewTree', 'Tree')}
        </button>
      ))}
    </div>
  )
}
