import type { NewTabMenuFocus } from './use-tab-bar-create-menu-shell'
import React from 'react'
import { DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { ProjectedAgentMenuItems } from '../../agent/launch-menu/AgentMenuItems'
import { OpenAgentSettingsMenuItem } from '../../agent/launch-menu/OpenAgentSettingsMenuItem'
import { TabBarAgentPickerEntry } from '../create-entry/TabBarAgentPickerEntry'
import { useTabBarCreateMenuController } from './use-tab-bar-create-menu-controller'
import {
  TabBarStaticCreateMenu,
  type TabBarStaticCreateMenuActions
} from './tab-bar-static-create-menu'
import { BotNewChatMenuItems } from '../../bots/BotNewChatMenuItems'
import { BotGroupNewThreadMenuItems } from '../../bots/BotGroupNewThreadMenuItems'
import type { TabBarProps } from '../tab-bar-props'
import type { TabBarRuntimeModel } from '../model/use-tab-bar-runtime-model'
import type { Bot } from '../../../../../shared/bot-types'
import type { BotGroup } from '../../../../../shared/bots/bot-group'
import { botHomeOffers, type BotNewChatAgent } from '../../../../../shared/bots/bot-agent-choices'
import type { BuiltInWindowsTerminalShell } from '../../../../../shared/shell/launch/windows-terminal-shell'
import { StartBoxRecentSetups } from '@/fleet/start-box/StartBoxRecentSetups'
import { StartBoxKindChips } from '@/fleet/start-box/StartBoxKindChips'
import { StartBoxAgentChip } from '@/fleet/start-box/StartBoxAgentChip'

/** A teammate's: what the owner's computer offers, read while the menu is open. */
export type SharedBotMenuOptions = {
  ownerAgents: readonly BotNewChatAgent[] | null
  hostShells: readonly BuiltInWindowsTerminalShell[] | null
} | null

type TabBarNewTabMenuBodyProps = {
  worktreeId: string
  resolvedGroupId: string
  terminalOnly: boolean
  showAgentLaunchItems: boolean
  excludedTabId: string | null
  newTabMenuOpen: boolean
  setNewTabMenuOpen: (open: boolean) => void
  queueNewActiveTerminalFocusAfterNewTabMenuClose: () => void
  queueTerminalTabFocusAfterNewTabMenuClose: (tabId: string) => void
  queueFocusAfterNewTabMenuClose: (focus: NewTabMenuFocus, synchronous?: true) => void
  mobileEmulatorEnabled: boolean
  managedBrowserCreationEnabled: boolean
  mobileEmulatorCreationEnabled: boolean
  workspaceHasSimulatorTab: boolean
  showMobileEmulatorIntroCallout: boolean
  showWindowsShellMenu: boolean
  projectRuntimeShellMenuMode: TabBarRuntimeModel['projectRuntimeShellMenuMode']
  defaultWindowsShell: string
  defaultWindowsPowerShellImplementation: TabBarRuntimeModel['defaultWindowsPowerShellImplementation']
  windowsTerminalCapabilities: TabBarRuntimeModel['windowsTerminalCapabilities']
  newTabMenuSurface: TabBarStaticCreateMenuActions['newTabMenuSurface']
  onNewTerminalTab: TabBarStaticCreateMenuActions['onNewTerminalTab']
  onNewTerminalWithShell: TabBarStaticCreateMenuActions['onNewTerminalWithShell']
  onNewBrowserTab: TabBarStaticCreateMenuActions['onNewBrowserTab']
  onNewSimulatorTab: TabBarStaticCreateMenuActions['onNewSimulatorTab']
  onNewFileTab: TabBarStaticCreateMenuActions['onNewFileTab']
  onOpenFileTab: TabBarStaticCreateMenuActions['onOpenFileTab']
  onOpenEntry: TabBarProps['onOpenEntry']
  bot: Bot | null
  sharedBot: SharedBotMenuOptions
  botGroup: BotGroup | null
  /** Forca fork: only the search field and results, as the Start box's own sidebar list. */
  startBoxList?: boolean
}

const NO_HOST_SHELLS: readonly BuiltInWindowsTerminalShell[] = []

// Mounted inside DropdownMenuContent so picker/row hooks run only while the menu is open.
export const TabBarNewTabMenuBody = React.memo(function TabBarNewTabMenuBody({
  worktreeId,
  resolvedGroupId,
  terminalOnly,
  showAgentLaunchItems,
  excludedTabId,
  newTabMenuOpen,
  setNewTabMenuOpen,
  queueNewActiveTerminalFocusAfterNewTabMenuClose,
  queueTerminalTabFocusAfterNewTabMenuClose,
  queueFocusAfterNewTabMenuClose,
  mobileEmulatorEnabled,
  managedBrowserCreationEnabled,
  mobileEmulatorCreationEnabled,
  workspaceHasSimulatorTab,
  showMobileEmulatorIntroCallout,
  showWindowsShellMenu,
  projectRuntimeShellMenuMode,
  defaultWindowsShell,
  defaultWindowsPowerShellImplementation,
  windowsTerminalCapabilities,
  newTabMenuSurface,
  onNewTerminalTab,
  onNewTerminalWithShell,
  onNewBrowserTab,
  onNewSimulatorTab,
  onNewFileTab,
  onOpenFileTab,
  onOpenEntry,
  bot,
  sharedBot,
  botGroup,
  startBoxList = false
}: TabBarNewTabMenuBodyProps): React.JSX.Element {
  const createMenu = useTabBarCreateMenuController({
    worktreeId,
    resolvedGroupId,
    newTabMenuOpen,
    terminalOnly,
    showAgentLaunchItems,
    includeChatOnlyInstalled: Boolean(bot && !sharedBot),
    mobileEmulatorEnabled,
    managedBrowserCreationEnabled,
    mobileEmulatorCreationEnabled,
    workspaceHasSimulatorTab,
    showWindowsShellMenu,
    projectRuntimeShellMenuMode,
    defaultWindowsShell,
    defaultWindowsPowerShellImplementation,
    windowsTerminalCapabilities,
    // A teammate's shells are the host's: it starts them, whatever this computer runs.
    hostShells: sharedBot ? (sharedBot.hostShells ?? NO_HOST_SHELLS) : undefined,
    onNewTerminalTab,
    onNewTerminalWithShell,
    onNewBrowserTab,
    onNewSimulatorTab,
    onNewFileTab,
    onOpenFileTab,
    queueNewActiveTerminalFocusAfterNewTabMenuClose,
    queueTerminalTabFocusAfterNewTabMenuClose,
    queueFocusAfterNewTabMenuClose
  })
  const {
    agentMenu,
    agentPickerInventory,
    selectPickerAgent,
    launchAgentRow,
    setCreateMenuQuery,
    createMenuOptions,
    windowsShellEntries,
    shellLaunchTarget,
    handleSelectCreateMenuOption,
    launchAgentFromNewTabEntry,
    showStaticCreateMenuItems: controllerShowsStaticItems
  } = createMenu
  // Forca fork (fleet/plans/start-box-results.md): the sidebar list shows no menu rows.
  const showStaticCreateMenuItems = controllerShowsStaticItems && !startBoxList
  const staticCreateMenuActions: TabBarStaticCreateMenuActions = {
    newTabMenuSurface,
    onNewTerminalTab,
    onNewTerminalWithShell,
    onNewBrowserTab,
    onNewSimulatorTab,
    onNewFileTab,
    onOpenFileTab
  }

  const botOffers = bot ? botHomeOffers(bot, agentMenu, sharedBot) : null
  const workspaceTabs = botOffers?.workspaceTabs ?? 'all'

  return (
    <>
      {!terminalOnly && onOpenEntry ? (
        <>
          <TabBarAgentPickerEntry
            inventory={agentPickerInventory}
            terminalPending={agentMenu.state === 'settled' && agentMenu.terminalPending}
            worktreeId={worktreeId}
            groupId={resolvedGroupId}
            excludedTabId={excludedTabId}
            menuOpen={newTabMenuOpen}
            menuOptions={createMenuOptions}
            // A group's home offers its agents only through its thread, below; a bot's
            // home searches its own chats in their place.
            hideAgents={botGroup !== null}
            botHome={
              bot && botOffers && !terminalOnly ? { bot, agents: botOffers.searchAgents } : null
            }
            onLaunchAgentOption={launchAgentFromNewTabEntry}
            onOpenDefaultTerminal={() => {
              queueNewActiveTerminalFocusAfterNewTabMenuClose()
              onNewTerminalTab()
            }}
            onOpenEntry={onOpenEntry}
            onQueryChange={setCreateMenuQuery}
            onQueueSwitchFocus={queueFocusAfterNewTabMenuClose}
            onSelectMenuOption={handleSelectCreateMenuOption}
            onDidOpenEntry={() => setNewTabMenuOpen(false)}
          />
          {showStaticCreateMenuItems ? <div aria-hidden="true" className="h-1.5" /> : null}
        </>
      ) : null}
      {/* While a query is typed, the bot's chats are search results above instead. */}
      {bot && botOffers && !terminalOnly && showStaticCreateMenuItems ? (
        <>
          <BotNewChatMenuItems
            bot={bot}
            offers={botOffers}
            workspaceId={worktreeId}
            model={agentMenu}
            runLaunch={launchAgentRow}
          />
          <DropdownMenuSeparator />
        </>
      ) : null}
      {botGroup && !terminalOnly ? (
        <>
          <BotGroupNewThreadMenuItems group={botGroup} />
          {showStaticCreateMenuItems ? <DropdownMenuSeparator /> : null}
        </>
      ) : null}
      {/* Forca fork: the own list's chip row: agent chip and kinds (start-box-results.md steps 3, 4). */}
      {showStaticCreateMenuItems || startBoxList ? (
        <TabBarStaticCreateMenu
          props={staticCreateMenuActions}
          groupId={resolvedGroupId}
          terminalOnly={terminalOnly}
          mobileEmulatorEnabled={mobileEmulatorEnabled}
          managedBrowserCreationEnabled={managedBrowserCreationEnabled}
          mobileEmulatorCreationEnabled={mobileEmulatorCreationEnabled}
          workspaceHasSimulatorTab={workspaceHasSimulatorTab}
          showMobileEmulatorIntroCallout={showMobileEmulatorIntroCallout}
          windowsShellEntries={windowsShellEntries}
          shellLaunchTarget={shellLaunchTarget}
          queueNewActiveTerminalFocusAfterNewTabMenuClose={
            queueNewActiveTerminalFocusAfterNewTabMenuClose
          }
          renderRow={
            startBoxList
              ? (items, layoutSetting) => (
                  <StartBoxKindChips
                    agent={
                      showAgentLaunchItems && !terminalOnly ? (
                        <StartBoxAgentChip
                          model={agentMenu}
                          runLaunch={launchAgentRow}
                          onLaunched={() => setNewTabMenuOpen(false)}
                        />
                      ) : null
                    }
                    showKinds={controllerShowsStaticItems}
                    items={items}
                    layoutSetting={layoutSetting}
                    onDone={() => setNewTabMenuOpen(false)}
                  />
                )
              : undefined
          }
        />
      ) : null}
      {showStaticCreateMenuItems && showAgentLaunchItems && !botGroup && workspaceTabs === 'all' ? (
        <>
          <DropdownMenuSeparator />
          {bot ? (
            <OpenAgentSettingsMenuItem variant="create" />
          ) : (
            <>
              {/* Forca fork: the Start box's recent agent setups (fleet/plans/launcher-sidebar.md). */}
              <StartBoxRecentSetups model={agentMenu} runLaunch={launchAgentRow} />
              <ProjectedAgentMenuItems
                model={agentMenu}
                pickerInventory={agentPickerInventory}
                onSelectPickerAgent={selectPickerAgent}
                hidePickerSearch={!terminalOnly && Boolean(onOpenEntry)}
                runLaunch={launchAgentRow}
              />
            </>
          )}
        </>
      ) : null}
    </>
  )
})
