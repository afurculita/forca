// Forca fork: Settings > Agents > "Where new chats work" (fleet/plans/chat-worktrees.md, phase 1).
import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { Label } from '@/components/ui/label'
import { SearchableSetting } from '@/components/settings/section-layout/SearchableSetting'
import { SettingsGroup } from '@/components/settings/section-layout/SettingsGroup'
import { SettingsSegmentedControl } from '@/components/settings/form-controls/SettingsFormControls'
import {
  chatWorkspaceChoice,
  type ChatWorkspaceChoice
} from '../../../../shared/fleet/chat-worktrees/chat-workspace-choice'
import {
  CHAT_WORKSPACE_SECTION_ID,
  getChatWorkspaceDescription,
  getChatWorkspaceTitle
} from './chat-workspace-search'

export function ChatWorkspaceSetting(): React.JSX.Element {
  const t = useTranslate()
  const value = useAppStoreKey('settings', (settings) =>
    chatWorkspaceChoice(settings?.chatWorkspace)
  )
  const title = getChatWorkspaceTitle()
  const description = getChatWorkspaceDescription()
  const choose = (next: ChatWorkspaceChoice): void => {
    void useAppStore.getState().updateSettings({ chatWorkspace: next })
  }
  return (
    <SettingsGroup id={CHAT_WORKSPACE_SECTION_ID}>
      <SearchableSetting
        title={title}
        description={description}
        className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
      >
        <div className="min-w-0 grow basis-44 space-y-0.5" data-forca-chat-workspace-setting>
          <Label>{title}</Label>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
        <SettingsSegmentedControl<ChatWorkspaceChoice>
          ariaLabel={title}
          value={value}
          onChange={choose}
          options={[
            { value: 'here', label: t('fleet.chatWorktrees.here', 'This workspace') },
            { value: 'own', label: t('fleet.chatWorktrees.own', 'Own worktree') },
            {
              value: 'own-when-busy',
              label: t('fleet.chatWorktrees.ownWhenBusy', 'Own worktree when busy')
            }
          ]}
        />
      </SearchableSetting>
    </SettingsGroup>
  )
}
