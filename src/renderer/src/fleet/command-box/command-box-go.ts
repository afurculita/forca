// Forca fork (FOR-427): a forca:// address in the Start box is its one row, "Go to …", so Enter
// goes there (fleet/plans/forca-urls.md, phase 6). It works with the command box switch off too.
import type { ActiveOption } from '@/components/tab-bar/create-entry/tab-create-entry-active-option'
import { isForcaPlaceAddress, typedForcaAddress } from '../forca-url/go/typed-forca-address'
import type { CommandBoxQuery } from './command-box-query'

/**
 * The Start box text to read: the command box's own text while its switch is on (only a plain
 * word can be an address), else the entry's search text.
 */
export function startBoxText(query: string, commandBox: CommandBoxQuery | null): string | null {
  if (!commandBox) {
    return query
  }
  return commandBox.mode === 'jump' ? commandBox.query : null
}

/** The "Go to" row when the text is a forca:// address or a local file:// link, else null. */
export function forcaGoRows(text: string | null): ActiveOption[] | null {
  const url = text ? typedForcaAddress(text, { files: true }) : null
  if (!url) {
    return null
  }
  return [
    {
      kind: 'forca',
      option: { id: 'forca-box:go', row: { kind: 'go', url, valid: isForcaPlaceAddress(url) } }
    }
  ]
}
