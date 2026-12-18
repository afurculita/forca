import type { MacApp } from './app-links'
import type { LinkAction } from './link-actions'
import type { LinkRule } from './link-rules'
import type { LinkRoutingSettings } from './link-routing-store'

/** Forca fork (fleet/plans/link-routing.md): where a routed link goes, and why. */

export type LinkReason =
  | { clue: 'open-tab' }
  | { clue: 'dev-server'; port: number }
  | { clue: 'agent'; agent: string | null }
  | { clue: 'pr' | 'mr' | 'issue'; number: number }
  | { clue: 'branch'; branch: string }
  | { clue: 'repo'; repo: string }
  | { clue: 'rule'; rule: LinkRule }
  /** The fallback "where the last link went" (Settings › Links). */
  | { clue: 'last-link' }
  /** A Zoom, Figma or Slack link, opened in its Mac app (step 4). */
  | { clue: 'app'; app: MacApp }
  /** A Google Meet call, sent to your other browser (step 4). */
  | { clue: 'meeting' }
  /** Notes of a meeting whose calendar event names this space (step 7). */
  | { clue: 'meeting-event'; title: string; space: string }
  /** A preview deploy of this workspace's branch, or of its linked pull request (next, step 6). */
  | { clue: 'preview'; branch: string | null; number: number | null }
  /** A task link: this workspace is linked to the task. */
  | { clue: 'task'; task: string }
  /** A sign-in return: back to the workspace with a tab on that site. */
  | { clue: 'sign-in'; site: string }

export type LinkRoute =
  | {
      kind: 'tab'
      worktreeId: string
      /** An open tab to show instead of opening a new one. */
      tabId: string | null
      reason: LinkReason
      /** A review comment or a failed run: the chip offers to hand it to the agent (step 5). */
      action?: LinkAction
    }
  /** A rule that keeps the link on screen, or sends it out of the workspaces. */
  | { kind: 'on-screen' | 'link-window' | 'system-browser'; reason: LinkReason }
  /** Opens in a Mac app through its own link (`zoommtg:`, `figma:`, `slack:`). */
  | { kind: 'app'; app: MacApp; appUrl: string; reason: LinkReason }

export type RouteSettings = Pick<LinkRoutingSettings, 'rules' | 'smart'>
