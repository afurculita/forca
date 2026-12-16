import { Boxes, Check, Settings2, SquareArrowOutUpRight } from 'lucide-react'
import {
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger
} from '@/components/ui/context-menu'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { workspaceOwnerKeys } from '@/lib/workspace/ownership/worktree-runtime-owner-state'
import { getExecutionHostIdForWorktree } from '@/lib/workspace/ownership/worktree-runtime-owner'
import { parseExecutionHostId } from '../../../../../shared/execution-host/execution-host'
import type { BrowserWorkspace } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import {
  DEFAULT_CONTAINER_LOOKS,
  type ForcaContainerLook,
  type ForcaContainerView
} from '../../../../../shared/fleet/browser-containers'
import { LookDot } from '../profiles/ProfileDot'
import { openBrowserProfileSettings } from '../profiles/ProfilePicker'
import { tabProfileId } from '../profiles/profile-inheritance'
import { createContainer, moveTabToContainer, openTabInContainer } from './container-actions'
import { useContainer, useContainersOf } from './container-store'

type Choice = ForcaContainerView | ForcaContainerLook
type TabAction = (tab: BrowserWorkspace, container: ForcaContainerView | null) => void

/** Until a profile has containers, the menu offers the default four; picking one makes it. */
function useChoices(parentProfileId: string): Choice[] {
  const containers = useContainersOf(parentProfileId)
  return containers.length > 0 ? containers : [...DEFAULT_CONTAINER_LOOKS]
}

async function resolveChoice(
  parentProfileId: string,
  choice: Choice
): Promise<ForcaContainerView | null> {
  return 'id' in choice ? choice : createContainer(parentProfileId, choice)
}

function ChoiceItems({
  tab,
  parentProfileId,
  currentId,
  action
}: {
  tab: BrowserWorkspace
  parentProfileId: string
  currentId: string | null
  action: TabAction
}): React.JSX.Element {
  const choices = useChoices(parentProfileId)
  return (
    <>
      {choices.map((choice) => {
        const id = 'id' in choice ? choice.id : null
        return (
          <ContextMenuItem
            key={id ?? choice.name}
            disabled={id !== null && id === currentId}
            onSelect={() => {
              void resolveChoice(parentProfileId, choice).then((container) => {
                if (container) {
                  action(tab, container)
                }
              })
            }}
          >
            <LookDot look={{ color: choice.color, emoji: choice.icon }} size="sm" />
            {choice.name}
            {id !== null && id === currentId ? <Check className="ml-auto size-3.5" /> : null}
          </ContextMenuItem>
        )
      })}
    </>
  )
}

/**
 * Tab menu: open the page in a container, or move this tab into one. For pages this computer runs,
 * local and SSH workspaces alike; a paired server's pages use that server's own profiles.
 */
export function ContainerMenuItems({ tab }: { tab: BrowserWorkspace }): React.JSX.Element | null {
  const t = useTranslate()
  const isLocal = useAppStoreFields(workspaceOwnerKeys, (state) => {
    const kind = parseExecutionHostId(getExecutionHostIdForWorktree(state, tab.worktreeId))?.kind
    return !tab.clientHost && (kind === 'local' || kind === 'ssh')
  })
  const profileId = tabProfileId(tab)
  const current = useContainer(profileId)
  const parentProfileId = current?.parentProfileId ?? profileId
  if (!isLocal || !window.api?.fleet?.browserContainers) {
    return null
  }
  return (
    <>
      <ContextMenuSeparator />
      <ContextMenuSub>
        <ContextMenuSubTrigger>
          <SquareArrowOutUpRight className="size-3.5" />
          {t('fleet.browserContainers.openIn', 'Open in container')}
        </ContextMenuSubTrigger>
        <ContextMenuSubContent>
          {current ? (
            <ContextMenuItem onSelect={() => openTabInContainer(tab, null)}>
              {t('fleet.browserContainers.none', 'No container')}
            </ContextMenuItem>
          ) : null}
          <ChoiceItems
            tab={tab}
            parentProfileId={parentProfileId}
            currentId={null}
            action={openTabInContainer}
          />
        </ContextMenuSubContent>
      </ContextMenuSub>
      <ContextMenuSub>
        <ContextMenuSubTrigger>
          <Boxes className="size-3.5" />
          {t('fleet.browserContainers.moveTo', 'Move to container')}
        </ContextMenuSubTrigger>
        <ContextMenuSubContent>
          <ContextMenuItem disabled={!current} onSelect={() => moveTabToContainer(tab, null)}>
            {t('fleet.browserContainers.none', 'No container')}
            {!current ? <Check className="ml-auto size-3.5" /> : null}
          </ContextMenuItem>
          <ChoiceItems
            tab={tab}
            parentProfileId={parentProfileId}
            currentId={current?.id ?? null}
            action={moveTabToContainer}
          />
          <ContextMenuSeparator />
          <ContextMenuItem onSelect={openBrowserProfileSettings}>
            <Settings2 className="size-3.5" />
            {t('fleet.browserContainers.manage', 'Manage containers…')}
          </ContextMenuItem>
        </ContextMenuSubContent>
      </ContextMenuSub>
    </>
  )
}
