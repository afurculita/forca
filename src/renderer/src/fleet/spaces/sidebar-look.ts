// Forca fork: one look for the spaces sidebar, so Work, Tabs, Chats and Folders line up.
// Text starts 12px from the sidebar edge everywhere: a list sits in SIDEBAR_LIST (6px) and its
// rows and sub-labels pad 6px more.

/** A section's header: "WORK", "TABS", "CHATS". */
export const SIDEBAR_SECTION_LABEL =
  'mt-2.5 flex h-7 items-center gap-1 px-3 text-[10.5px] font-semibold tracking-[0.06em] text-muted-foreground/60 uppercase'

/** The box around a section's rows. */
export const SIDEBAR_LIST = 'px-1.5'

/** A group inside a section: "Now", "Plans", "Local pages". */
export const SIDEBAR_GROUP_LABEL =
  'flex items-center gap-1 px-1.5 pt-2.5 pb-1 text-[11px] font-medium text-muted-foreground/70'

/** A count after a label. */
export const SIDEBAR_COUNT = 'font-normal tabular-nums text-muted-foreground/50'
