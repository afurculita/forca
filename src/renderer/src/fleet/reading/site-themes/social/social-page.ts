// Forca fork: what Forca does when a Facebook, Instagram or X page tells it something
// (fleet/plans/essential-sites.md, step 4, LOCAL-398): how many posts it folded (for "Aa"), and
// that the page holds a long X thread (the 📖 lights up; the line on the page opens it).
import { create } from 'zustand'
import { openReading } from '../../reading-actions'
import { useReading } from '../../reading-store'
import { readSocialMessage } from './social-script'
import { openUrlInSplit } from '../../../browser/new-tab/new-tab-open'
import { useAppStore } from '@/store'
import { navigatePage } from '../../../focus/focus-site-actions'
import { ownWorkspaceValues } from '@/lib/workspace/ownership/own-workspace-entries'
import { useXSeen } from './x-seen'
import { useReddit } from './reddit-store'
import { openFromGithub } from './github-open-action'
import type { GithubChecks } from './social-types'

type SocialPageState = {
  /** Page id -> posts folded there now. */
  folded: Record<string, number>
  /** Pages showing their folded posts until they reload ("Show them" in "Aa"). */
  showFolded: Record<string, boolean>
  /** Page id -> unread mails in its Gmail inbox (step 6, FOR-400). */
  unread: Record<string, number>
  setUnread: (pageId: string, count: number) => void
  /** Page id -> the checks of the pull request it shows (step 7, FOR-401); absent when none. */
  checks: Record<string, Exclude<GithubChecks, 'none'>>
  setChecks: (pageId: string, state: GithubChecks) => void
  setFolded: (pageId: string, count: number) => void
  showAll: (pageId: string, on: boolean) => void
}

export const useSocialPages = create<SocialPageState>((set) => ({
  folded: {},
  showFolded: {},
  unread: {},
  checks: {},
  setChecks: (pageId, value) =>
    set((state) => {
      if ((state.checks[pageId] ?? 'none') === value) {
        return state
      }
      const checks = { ...state.checks }
      if (value === 'none') {
        delete checks[pageId]
      } else {
        checks[pageId] = value
      }
      return { checks }
    }),
  setUnread: (pageId, count) =>
    set((state) =>
      (state.unread[pageId] ?? 0) === count
        ? state
        : { unread: { ...state.unread, [pageId]: count } }
    ),
  setFolded: (pageId, count) =>
    set((state) =>
      state.folded[pageId] === count ? state : { folded: { ...state.folded, [pageId]: count } }
    ),
  showAll: (pageId, on) => set((state) => ({ showFolded: { ...state.showFolded, [pageId]: on } }))
}))

export function onSocialPageMessage(pageId: string, line: string): void {
  const message = readSocialMessage(line)
  if (!message) {
    return
  }
  if (message.type === 'folded') {
    useSocialPages.getState().setFolded(pageId, message.count)
  } else if (message.type === 'thread') {
    useReading.getState().setReadable(pageId, true)
  } else if (message.type === 'read-thread') {
    void openReading(pageId)
  } else if (message.type === 'beside') {
    const worktreeId = worktreeOfPage(pageId)
    if (worktreeId) {
      openUrlInSplit(worktreeId, message.url)
    }
  } else if (message.type === 'seen' || message.type === 'visit') {
    useXSeen.getState().take(message)
  } else if (message.type === 'unread') {
    useSocialPages.getState().setUnread(pageId, message.count)
  } else if (message.type === 'checks') {
    useSocialPages.getState().setChecks(pageId, message.state)
  } else if (message.type === 'github-open') {
    void openFromGithub(pageId, message)
  } else if (message.type === 'reddit-visit') {
    useReddit.getState().visit(message.thread, Date.now())
  } else if (message.type === 'reddit-site') {
    useReddit.getState().setOld(message.old)
  }
}

function worktreeOfPage(pageId: string): string | null {
  return pageOf(pageId)?.worktreeId ?? null
}

function pageOf(pageId: string): { worktreeId: string; url: string } | null {
  for (const pages of ownWorkspaceValues(useAppStore.getState().browserPagesByWorkspace)) {
    const page = pages.find((candidate) => candidate.id === pageId)
    if (page) {
      return page
    }
  }
  return null
}

/** Old or new Reddit from "Aa": remembers the choice and moves this page to that site. */
export function switchRedditSite(pageId: string, old: boolean): void {
  useReddit.getState().setOld(old)
  const url = pageOf(pageId)?.url
  if (!url) {
    return
  }
  try {
    const parsed = new URL(url)
    if (!/(^|\.)reddit\.com$/.test(parsed.hostname)) {
      return
    }
    parsed.hostname = old ? 'old.reddit.com' : 'www.reddit.com'
    if (parsed.toString() !== url) {
      navigatePage(pageId, parsed.toString())
    }
  } catch {
    // Not an address.
  }
}
