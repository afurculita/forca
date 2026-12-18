// Forca fork (fleet/plans/start-box-results.md, steps 3 and 4): the row under the Start box in its
// own list: the agent chip on the left (StartBoxAgentChip.tsx), the kind chips on the right. The
// kind chips are The same items as the "+" menu's icon row (terminal, browser, Markdown, plugin kinds,
// mobile emulator), in the order and with the hidden ones the Customize setting saved. One click
// opens that kind under the view on screen; ⌥-click opens it in a new room (the box's click
// listener notes the pick before the item runs). Shown only while the box is empty, at the right
// end of the row, where the command box toolbar will go (fleet/plans/command-box.md).
import React, { useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { TabBarCreateRowIcons } from '@/components/tab-bar/create-menu/TabBarCreateRowIcons'
import type { TabBarCreateRowItem } from '@/components/tab-bar/create-menu/tab-bar-create-row-item'
import { useCreateRowScroller } from '@/components/tab-bar/create-menu/use-create-row-scroller'
import { useCreateRowHoverTooltip } from '@/components/tab-bar/create-menu/use-create-row-hover-tooltip'
import {
  arrangeNewTabMenuItems,
  type NewTabMenuSettings
} from '../../../../shared/new-tab-menu/new-tab-menu-layout'

// The icon row grows to fill its parent; here it hugs the right end and still scrolls when narrow.
const ROW_CLASS =
  'flex min-w-0 flex-1 justify-end [&>div]:flex-initial [&>div>div:first-child]:flex-initial'

export function StartBoxKindChips({
  agent,
  showKinds,
  items,
  layoutSetting,
  onDone
}: {
  /** The agent chip, shown whether or not text is typed. */
  agent: React.ReactNode
  /** The kinds show only while the box is empty. */
  showKinds: boolean
  items: readonly TabBarCreateRowItem[]
  layoutSetting: keyof NewTabMenuSettings
  /** Closes the box once a kind has opened. */
  onDone: () => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const layout = useAppStoreKey('settings', (settings) => settings?.[layoutSetting])
  // A turned-off feature is never shown; the "+" menu's Customize is where it comes back.
  const visible = arrangeNewTabMenuItems(items, layout).visible.filter((item) => !item.enable)
  const [hovered, setHovered] = useState<number | null>(null)
  const tooltip = useCreateRowHoverTooltip()
  const { scrollerRef, attachScroller, overflow } = useCreateRowScroller()

  const kinds = showKinds && visible.length > 0
  if (!agent && !kinds) {
    return null
  }
  return (
    <div
      data-testid="start-box-chips"
      className="flex h-8 shrink-0 items-center gap-1 border-t border-black/10 px-1 dark:border-white/10"
      // The cursor stays in the box's text field when a chip is pressed.
      onMouseDown={(event) => event.preventDefault()}
    >
      {agent}
      <div
        role="toolbar"
        aria-label={t('fleet.startBox.kinds', 'Open a new view')}
        data-testid={kinds ? 'start-box-kinds' : undefined}
        className={kinds ? ROW_CLASS : 'hidden'}
      >
        <TabBarCreateRowIcons
          items={visible}
          highlightedIndex={hovered}
          tooltipIndex={tooltip.tooltipIndex}
          overflow={overflow}
          scrollerRef={scrollerRef}
          attachScroller={attachScroller}
          onEscape={onDone}
          onHover={(index, pressed) => {
            setHovered(index)
            tooltip.hover(index, pressed)
          }}
          onPress={tooltip.press}
          onRun={(item) => {
            item.run()
            onDone()
          }}
        />
      </div>
    </div>
  )
}
