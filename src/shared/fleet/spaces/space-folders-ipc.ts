import type { LinkSender } from '../link-routing'

/** Forca fork: space folders and outside links into the current space. */
export const FLEET_SPACE_FOLDER_CHANNELS = {
  /** Renderer to main: the folder that holds every space folder (`~/Forca/Spaces`). */
  foldersParent: 'fleet:spaces:foldersParent',
  /** Renderer to main: run `git init` in a space folder. */
  gitInit: 'fleet:spaces:gitInit',
  /** Renderer to main: this window opens outside links in the current space, or stops. */
  linkHandler: 'fleet:spaces:linkHandler',
  /** Main to the window: open this outside link as a space tab (with the app that sent it). */
  openLink: 'fleet:spaces:openLink'
} as const

/** Where links from other apps open: the current space (default) or the link window. */
export type OutsideLinkMode = 'space' | 'window'

export type FleetSpaceFoldersApi = {
  foldersParent: () => Promise<string>
  gitInit: (path: string) => Promise<{ ok: true } | { ok: false; message: string }>
  /** The window takes outside links in `mode`; 'window' hands them back to the link window. */
  setLinkHandler: (mode: OutsideLinkMode) => Promise<void>
  /** `sender` is null off the Mac, or when no other app was in front. */
  onOpenLink: (listener: (url: string, sender: LinkSender | null) => void) => () => void
}
