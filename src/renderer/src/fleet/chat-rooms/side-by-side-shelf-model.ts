import type { OutsideSplit, SplitDirection, SplitPart } from './outside-split-model'

// Forca fork (fleet/plans/simple-screens.md, "How the sidebar shows an outside split", build step
// 7): how a row of the "Side by side" shelf names its split. Pure, so the rules are tested alone.

/** "|" between parts side by side, "/" between parts one above the other. */
export function splitSeparator(direction: SplitDirection): string {
  return direction === 'column' ? '/' : '|'
}

/**
 * The shelf row's name: each part's name, joined by the split's separator. A part named by its
 * own sidebar row ("google.com", the chat's title); a part with no name yet is left out.
 */
export function splitRowName(
  split: Pick<OutsideSplit, 'direction' | 'parts'>,
  nameOf: (part: SplitPart) => string
): string {
  return split.parts
    .map((part) => nameOf(part).trim())
    .filter((name) => name.length > 0)
    .join(` ${splitSeparator(split.direction)} `)
}

/** The name of a tab part: its AI name when it has one, as its Tabs row shows, else its label. */
export function tabPartName(
  tabId: string,
  aiTitles: Readonly<Record<string, string>>,
  labels: ReadonlyMap<string, string>
): string {
  return aiTitles[tabId] ?? labels.get(tabId) ?? ''
}
