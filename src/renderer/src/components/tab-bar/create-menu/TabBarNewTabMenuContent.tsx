import React from 'react'
import type { TabBarProps } from '../tab-bar-props'
import type { TabBarRuntimeModel } from '../model/use-tab-bar-runtime-model'
import type { TabBarCreateMenuShell } from './use-tab-bar-create-menu-shell'
import { TabBarNewTabMenuBody, type SharedBotMenuOptions } from './TabBarNewTabMenuBody'
import { NewTabMenuContent } from '../menu-fit/NewTabMenuContent'
import type { Bot } from '../../../../../shared/bot-types'
import type { BotGroup } from '../../../../../shared/bots/bot-group'
import { advanceAgentSessionsTourPastNewTab } from '@/components/contextual-tours/agent-sessions-tour-new-tab'
import { floatingTerminalCreateActions } from '@/components/floating-terminal/workspace/use-floating-terminal-create-actions'
import { isFloatingWorkspaceId } from '../../../../../shared/workspace/identity/floating-workspace-worktree'
import { isImeOwnedKeyboardEvent } from '@/lib/text-input/ime/ime-composition-keyboard-event'
import { StartBoxListFrame } from '@/fleet/start-box/StartBoxListFrame'

export type TabBarNewTabMenuContentProps = {
  props: TabBarProps
  runtime: TabBarRuntimeModel
  createMenu: TabBarCreateMenuShell
  activeUnifiedTabId: string | null
  activeClientHostedBrowserRowId: string | null
  bot: Bot | null
  sharedBot: SharedBotMenuOptions
  botGroup: BotGroup | null
  /** Forca fork: draw only the search field and results, into the Start box's sidebar list. */
  startBoxList?: boolean
}

export function TabBarNewTabMenuContent({
  props,
  runtime,
  createMenu,
  activeUnifiedTabId,
  activeClientHostedBrowserRowId,
  bot,
  sharedBot,
  botGroup,
  startBoxList = false
}: TabBarNewTabMenuContentProps): React.JSX.Element {
  // The floating panel's menu leads with Markdown, opens local documents and has no agent picker.
  const floatingPanel = isFloatingWorkspaceId(props.worktreeId)
  const dismissedByEscapeRef = React.useRef(false)
  const menuOpen = createMenu.newTabMenuOpen
  React.useEffect(() => {
    if (!menuOpen) {
      return
    }
    // Window capture runs before the Radix layers whose Escape closes the menu ahead of React handlers.
    const trackKey = (event: KeyboardEvent): void => {
      dismissedByEscapeRef.current = event.key === 'Escape' && !isImeOwnedKeyboardEvent(event)
    }
    const clear = (): void => {
      dismissedByEscapeRef.current = false
    }
    window.addEventListener('keydown', trackKey, true)
    window.addEventListener('pointerdown', clear, true)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', trackKey, true)
      window.removeEventListener('pointerdown', clear, true)
      window.removeEventListener('blur', clear)
    }
  }, [menuOpen])
  // Forca fork: the Start box's sidebar list has no menu around it.
  const Frame = startBoxList ? StartBoxListFrame : NewTabMenuContent
  return (
    <Frame
      align="start"
      sideOffset={6}
      className="w-[26rem] max-w-[calc(100vw-1rem)] rounded-xl border-black/15 p-1 shadow-[0_24px_56px_rgba(0,0,0,0.28),0_4px_12px_rgba(0,0,0,0.12)] dark:border-white/15"
      onCloseAutoFocus={(event) => {
        const dismissedByEscape = dismissedByEscapeRef.current
        dismissedByEscapeRef.current = false
        createMenu.handleNewTabMenuCloseAutoFocus(event, dismissedByEscape)
        advanceAgentSessionsTourPastNewTab()
      }}
    >
      <TabBarNewTabMenuBody
        worktreeId={props.worktreeId}
        resolvedGroupId={runtime.resolvedGroupId}
        terminalOnly={props.terminalOnly ?? false}
        showAgentLaunchItems={props.showAgentLaunchItems ?? true}
        excludedTabId={activeClientHostedBrowserRowId === null ? activeUnifiedTabId : null}
        newTabMenuOpen={createMenu.newTabMenuOpen}
        setNewTabMenuOpen={createMenu.setNewTabMenuOpen}
        queueNewActiveTerminalFocusAfterNewTabMenuClose={
          createMenu.queueNewActiveTerminalFocusAfterNewTabMenuClose
        }
        queueTerminalTabFocusAfterNewTabMenuClose={
          createMenu.queueTerminalTabFocusAfterNewTabMenuClose
        }
        queueFocusAfterNewTabMenuClose={createMenu.queueFocusAfterNewTabMenuClose}
        mobileEmulatorEnabled={runtime.mobileEmulatorEnabled}
        managedBrowserCreationEnabled={runtime.managedBrowserCreationEnabled}
        mobileEmulatorCreationEnabled={runtime.mobileEmulatorCreationEnabled}
        workspaceHasSimulatorTab={runtime.workspaceHasSimulatorTab}
        showMobileEmulatorIntroCallout={runtime.showMobileEmulatorIntroCallout}
        showWindowsShellMenu={runtime.showWindowsShellMenu}
        projectRuntimeShellMenuMode={runtime.projectRuntimeShellMenuMode}
        defaultWindowsShell={runtime.defaultWindowsShell}
        defaultWindowsPowerShellImplementation={runtime.defaultWindowsPowerShellImplementation}
        windowsTerminalCapabilities={runtime.windowsTerminalCapabilities}
        newTabMenuSurface={floatingPanel ? 'floating-panel' : 'tab-bar'}
        onNewTerminalTab={props.onNewTerminalTab}
        onNewTerminalWithShell={props.onNewTerminalWithShell}
        onNewBrowserTab={props.onNewBrowserTab}
        onNewSimulatorTab={props.onNewSimulatorTab}
        onNewFileTab={props.onNewFileTab}
        onOpenFileTab={
          floatingPanel
            ? () => floatingTerminalCreateActions.openFloatingMarkdownTab(runtime.resolvedGroupId)
            : props.onOpenFileTab
        }
        onOpenEntry={floatingPanel ? undefined : props.onOpenEntry}
        bot={bot}
        sharedBot={sharedBot}
        botGroup={botGroup}
        startBoxList={startBoxList}
      />
    </Frame>
  )
}
