// Forca fork: the shapes shared by the Hacker News page scripts (fleet/plans/hacker-news.md). Types
// only: the scripts themselves go to the page as source text and cannot import anything.

/** The Hacker News tools, each with its own switch in "Aa". */
export const HN_TOOLS = [
  'lines',
  'newMarks',
  'foldOld',
  'keys',
  'parents',
  'users',
  'map',
  'search',
  'loadAll',
  'lists',
  'beside',
  'reply',
  'code'
] as const

export type HnTool = (typeof HN_TOOLS)[number]

/** On by default; folding threads with nothing new is the one that starts off. */
export const HN_TOOL_DEFAULTS: Record<HnTool, boolean> = {
  lines: true,
  newMarks: true,
  foldOld: false,
  keys: true,
  parents: true,
  users: true,
  map: true,
  search: true,
  loadAll: true,
  lists: true,
  beside: true,
  reply: true,
  code: true
}

export type HnOptions = {
  /** True only for the script that takes everything out again. */
  off: boolean
  /** Replies deeper than this start folded; 0 folds nothing. */
  fold: number
  markPoster: boolean
  tools: Record<HnTool, boolean>
  /** Translated words, with {{name}} slots. */
  words: Record<string, string>
}

export type HnSeen = { prev: string[]; had: boolean }

/** 'all' hides the comment's text and its replies; 'replies' only its replies. */
export type HnFold = 'all' | 'replies'

export type HnComment = {
  row: HTMLElement
  id: string
  depth: number
  user: string
  userLink: HTMLElement | null
  body: HTMLElement | null
  /** Index of the comment this one answers, or -1. */
  parent: number
  /** How many replies sit under it, at any depth. */
  size: number
  /** How many of those are new since the last visit. */
  fresh: number
  isNew: boolean
}

/** What every Hacker News page script gets from the core. */
export type HnCtx = {
  doc: Document
  win: Window
  options: HnOptions
  tools: Record<HnTool, boolean>
  /** The thread's id on an item page, else ''. */
  item: string
  comments: HnComment[]
  /** True when an earlier visit to this thread was remembered. */
  visited: boolean
  /** Runs the whole script again, as after new comments came in. */
  again: () => void
  later: (undo: () => void) => void
  on: (
    target: EventTarget,
    type: string,
    listener: (event: Event) => void,
    capture?: boolean
  ) => void
  /** A new element, removed again on undo. */
  make: (tag: string, attrs?: Record<string, string>, text?: string) => HTMLElement
  /** Adds a class, removed again on undo. */
  mark: (node: Element, name: string) => void
  load: (key: string) => unknown
  save: (key: string, value: unknown) => void
  say: (key: string, vars?: Record<string, string | number>) => string
  /** Tells Forca something: it reads console messages that start with "forca-hn:". */
  send: (type: string, data: Record<string, string>) => void
  /** The toolbar, or null where there is none (lists, pages without comments). */
  bar: HTMLElement | null
  rail: HTMLElement | null
  button: (label: string, onClick: () => void, title?: string) => HTMLElement | null
  folds: Map<number, HnFold>
  setFold: (index: number, fold: HnFold | null) => void
  setFolds: (next: Map<number, HnFold>) => void
  toggle: (index: number) => void
  /** Unfolds whatever hides this comment. */
  reveal: (index: number) => void
  visible: (index: number) => boolean
  current: () => number
  setCurrent: (index: number, scroll: boolean) => void
  nextNew: () => void
  /** Runs after each fold change. */
  afterRefresh: (() => void)[]
  /** Set by the search script, so a key can open it. */
  openSearch: (() => void) | null
}

export type HnFeature = (ctx: HnCtx) => void
