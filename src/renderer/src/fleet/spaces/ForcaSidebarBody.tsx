import React from 'react'
import { isPairedWebClientWindow } from '@/app-shell/chrome/desktop-window-chrome'
import { SeveredTerminalDaemonBanner } from '@/components/maintenance/terminal-daemon/SeveredTerminalDaemonBanner'
import { StalledTerminalDaemonBanner } from '@/components/maintenance/terminal-daemon/StalledTerminalDaemonBanner'
import { LocalGitToolchainScanBanner } from '@/components/repo/toolchain/LocalGitToolchainScanBanner'
import { WslSidebarAskSlot } from '@/components/wsl-move/WslSidebarAskSlot'
import { ChatRenameDialog } from '../sidebar-menus/ChatRenameDialog'
import { SpaceSidebar } from './SpaceSidebar'

/**
 * Forca fork: the left sidebar's body in spaces mode, drawn in place of upstream's nav and its
 * Projects, Bots and Threads sections (fleet/plans/space-sidebar-sections.md). Upstream's
 * maintenance banners stay; everything else is ours.
 */
export function ForcaSidebarBody(): React.JSX.Element {
  return (
    <>
      {isPairedWebClientWindow() ? null : (
        <>
          <SeveredTerminalDaemonBanner />
          <StalledTerminalDaemonBanner />
        </>
      )}
      <LocalGitToolchainScanBanner />
      <WslSidebarAskSlot />
      <SpaceSidebar />
      <ChatRenameDialog />
    </>
  )
}
