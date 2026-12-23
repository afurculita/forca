import React from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { useSpaces } from '../spaces-store'
import type { SpaceSectionId } from '../space-sections'

type Translate = ReturnType<typeof useTranslate>

function sectionName(id: SpaceSectionId, t: Translate): string {
  switch (id) {
    case 'favorites':
      return t('fleet.spaces.sections.favorites', 'Favorites')
    case 'links':
      return t('fleet.spaces.sections.links', 'Links')
    case 'needsYou':
      return t('fleet.spaces.sections.needsYou', 'Needs you')
    case 'work':
      return t('fleet.spaces.sections.work', 'Work')
    case 'tabs':
      return t('fleet.spaces.sections.tabs', 'Tabs')
    case 'chats':
      return t('fleet.spaces.sections.chats', 'Chats')
    case 'threads':
      return t('fleet.spaces.sections.threads', 'Threads')
    case 'children':
      return t('fleet.spaces.sections.children', 'Child workspaces')
    case 'folders':
      return t('fleet.spaces.sections.folders', 'Folders')
  }
}

/** Forca fork: the space sidebar's sections, each with a switch and a place in the order. */
export function SpaceSectionsSettings(): React.JSX.Element {
  const t = useTranslate()
  const sections = useSpaces((state) => state.sections)
  const needsYou = useSpaces((state) => state.needsYou)
  const store = useSpaces.getState
  const last = sections.order.length - 1
  return (
    <div className="py-2">
      {sections.order.map((id, index) => {
        const name = sectionName(id, t)
        // Needs you keeps its own setting, which older builds also read.
        const shown = id === 'needsYou' ? needsYou : !sections.hidden.includes(id)
        return (
          <div
            key={id}
            data-forca-space-section-row={id}
            className="flex items-center gap-2.5 py-1.5"
          >
            <span className="min-w-0 flex-1 truncate text-sm">{name}</span>
            <div className="flex items-center">
              <Button
                variant="ghost"
                size="icon-xs"
                disabled={index === 0}
                aria-label={t('fleet.spaces.sections.moveUp', 'Move {{name}} up', { name })}
                onClick={() => store().moveSection(id, -1)}
              >
                <ChevronUp />
              </Button>
              <Button
                variant="ghost"
                size="icon-xs"
                disabled={index === last}
                aria-label={t('fleet.spaces.sections.moveDown', 'Move {{name}} down', { name })}
                onClick={() => store().moveSection(id, 1)}
              >
                <ChevronDown />
              </Button>
            </div>
            <Switch
              checked={shown}
              aria-label={t('fleet.spaces.sections.show', 'Show {{name}}', { name })}
              onCheckedChange={(on) =>
                id === 'needsYou' ? store().setNeedsYou(on) : store().showSection(id, on)
              }
            />
          </div>
        )
      })}
    </div>
  )
}
