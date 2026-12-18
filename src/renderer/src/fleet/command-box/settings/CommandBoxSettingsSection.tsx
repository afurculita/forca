import { useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { SettingsSection } from '@/components/settings/section-layout/SettingsSection'
import { SettingsGroup } from '@/components/settings/section-layout/SettingsGroup'
import { matchesSettingsSearch } from '@/components/settings/search/settings-search'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useSpaceList } from '@/fleet/spaces/space-data'
import { useWebShortcuts, type WebShortcutDraft } from '../web-shortcuts-store'
import {
  COMMAND_BOX_SETTINGS_SECTION_ID,
  getCommandBoxSettingsDescription,
  getCommandBoxSettingsEntriesByKey,
  getCommandBoxSettingsSearchEntries,
  getCommandBoxSettingsTitle
} from './command-box-settings-search'
import { WebShortcutForm } from './WebShortcutForm'
import { WebShortcutRow } from './WebShortcutRow'

const NEW_SHORTCUT: WebShortcutDraft = {
  keyword: '',
  name: '',
  url: '',
  opensIn: 'page',
  spaceId: null
}

/**
 * Forca fork (fleet/plans/command-box.md, step 1): Settings › Command box. The web keywords the
 * ⌘T box knows: add your own, edit or hide the built-in ones, and tie one to a space.
 */
export function CommandBoxSettingsSection(): React.JSX.Element {
  const t = useTranslate()
  const query = useAppStoreKey('settingsSearchQuery', (value) => value)
  const store = useWebShortcuts()
  const spaces = useSpaceList()
  // Which row is open for editing: a shortcut id, 'new' for the add form, or null.
  const [editing, setEditing] = useState<string | null>(null)
  const entries = getCommandBoxSettingsEntriesByKey()
  const title = getCommandBoxSettingsTitle(t)
  const showAll = matchesSettingsSearch(query, [{ title }])
  const spaceName = (spaceId: string | null): string | null =>
    spaceId === null ? '' : (spaces.find((space) => space.id === spaceId)?.name ?? null)
  return (
    <SettingsSection
      id={COMMAND_BOX_SETTINGS_SECTION_ID}
      title={title}
      description={getCommandBoxSettingsDescription(t)}
      searchEntries={getCommandBoxSettingsSearchEntries(t)}
    >
      {showAll || matchesSettingsSearch(query, [entries.shortcuts]) ? (
        <SettingsGroup
          id={entries.shortcuts.targetSectionId}
          title={entries.shortcuts.title}
          description={entries.shortcuts.description}
        >
          <div className="flex flex-col gap-0.5" data-testid="web-shortcut-list">
            {store.shortcuts.map((shortcut) =>
              editing === shortcut.id ? (
                <WebShortcutForm
                  key={shortcut.id}
                  initial={shortcut}
                  spaces={spaces}
                  onSave={(draft) => {
                    const problem = store.update(shortcut.id, draft)
                    if (!problem) {
                      setEditing(null)
                    }
                    return problem
                  }}
                  onCancel={() => setEditing(null)}
                />
              ) : (
                <WebShortcutRow
                  key={shortcut.id}
                  shortcut={shortcut}
                  spaceName={spaceName(shortcut.spaceId)}
                  onEdit={() => setEditing(shortcut.id)}
                  onHidden={(hidden) => store.setHidden(shortcut.id, hidden)}
                  onRemove={() => store.remove(shortcut.id)}
                />
              )
            )}
          </div>
          {editing === 'new' ? (
            <WebShortcutForm
              initial={NEW_SHORTCUT}
              spaces={spaces}
              onSave={(draft) => {
                const problem = store.add(draft)
                if (!problem) {
                  setEditing(null)
                }
                return problem
              }}
              onCancel={() => setEditing(null)}
            />
          ) : null}
          <div className="flex items-center gap-2 pt-2">
            <Button
              type="button"
              size="xs"
              variant="outline"
              disabled={editing === 'new'}
              onClick={() => setEditing('new')}
            >
              {t('fleet.commandBox.add', 'Add shortcut')}
            </Button>
            <Button
              type="button"
              size="xs"
              variant="ghost-muted"
              onClick={() => {
                setEditing(null)
                store.restoreDefaults()
              }}
            >
              {t('fleet.commandBox.restore', 'Restore defaults')}
            </Button>
          </div>
        </SettingsGroup>
      ) : null}
    </SettingsSection>
  )
}
