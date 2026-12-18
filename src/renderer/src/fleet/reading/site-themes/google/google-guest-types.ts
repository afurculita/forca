// Forca fork: the Google Search tools' options (fleet/plans/essential-sites.md, step 3, LOCAL-397).

export const GOOGLE_TOOLS = ['keys', 'hideSites', 'peek'] as const
export type GoogleTool = (typeof GOOGLE_TOOLS)[number]

export const GOOGLE_TOOL_DEFAULTS: Record<GoogleTool, boolean> = {
  keys: true,
  hideSites: true,
  peek: true
}

/** Text the page shows, already translated. `{{site}}` and `{{count}}` are filled in the page. */
export type GoogleWords = {
  hid: string
  undo: string
  hiddenCount: string
  show: string
  hideSite: string
}

export type GoogleOptions = {
  off: boolean
  tools: Record<GoogleTool, boolean>
  /** Sites whose results never show, like "pinterest.com" (a subdomain matches too). */
  hidden: string[]
  words: GoogleWords
}

/** What the page asks Forca to do; read from console lines that start with "forca-google:". */
export type GoogleMessage =
  | { type: 'background' | 'peek'; url: string }
  | { type: 'peek-close' | 'peek-keep' }
  | { type: 'hide' | 'unhide'; site: string }

export const GOOGLE_MESSAGE_PREFIX = 'forca-google:'

/** One result on the page: its block, its title link, where it opens and its site ('' when unknown). */
export type GoogleResult = { box: HTMLElement; link: HTMLAnchorElement; url: string; site: string }
