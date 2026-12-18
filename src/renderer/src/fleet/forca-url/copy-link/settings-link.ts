// Forca fork (FOR-425): the forca:// link of a Settings section, for its hover link button.
import { SETTINGS_PAGES } from '@/components/settings/navigation/settings-pages'
import { formatForcaUrl } from '../../../../../shared/fleet/forca-url/forca-url-format'
import { parseForcaUrl } from '../../../../../shared/fleet/forca-url/forca-url-parse'

/**
 * `forca://settings/<page>#<section>` for a section that is one of a sidebar page's panes; the
 * `#section` is left off when it is the page's only pane. Null for sections no page lists.
 */
export function settingsSectionLink(sectionId: string): string | null {
  const page = SETTINGS_PAGES.find((candidate) => candidate.members.includes(sectionId))
  if (!page) {
    return null
  }
  const lone = page.members.length === 1 && page.members[0] === sectionId
  const url = formatForcaUrl({ kind: 'settings', page: page.id, section: lone ? null : sectionId })
  return parseForcaUrl(url) ? url : null
}
