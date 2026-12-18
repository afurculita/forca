import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store/index'
import { openTabIn } from '../browser/sidebar-tabs/open-tabs'
import { spaceLooks } from '../spaces/space-home'
import { undoLanding } from './land-in'
import { showLearnedChip } from './LinkLearnedChip'
import { settleLater, useLinkLog, type LandingRecord } from './link-log'
import { ruleMatchText } from './link-reason-text'
import { firstMatchingRule, type LinkRule } from './link-rules'
import { useLinkRouting, type UnsortedLink } from './link-routing-store'
import { spaceWorkspace } from './link-spaces'
import { triedOrder } from './links-page/links-page-model'

/**
 * Forca fork (fleet/plans/link-routing-next.md, step 7): when a new rule (yours, Arc's or learned)
 * fits links waiting in Unsorted, Forca files them in its space: each opens there quietly, with a
 * landing record, and one receipt says so with Undo, which puts them back in Unsorted.
 */

type Filed = { landing: LandingRecord; link: UnsortedLink }

/** The rules turned on in this change: new ones, or ones turned back on. */
function freshRules(rules: readonly LinkRule[], before: readonly LinkRule[]): Set<string> {
  const known = new Set(before.filter((rule) => rule.enabled).map((rule) => rule.id))
  return new Set(rules.filter((rule) => rule.enabled && !known.has(rule.id)).map((rule) => rule.id))
}

function fileOne(link: UnsortedLink, rule: LinkRule, spaceId: string): Filed | null {
  const state = useAppStore.getState()
  const worktreeId = spaceWorkspace(state, spaceId)
  const tab = worktreeId ? openTabIn(worktreeId, link.url, { quiet: true }) : null
  if (!worktreeId || !tab) {
    return null
  }
  const routing = useLinkRouting.getState()
  routing.removeUnsorted(link.id)
  routing.countRuleUse(rule.id)
  const before = state.activeWorktreeId
  const quiet = before !== worktreeId
  if (quiet) {
    routing.noteQuiet({ worktreeId, tabId: tab.id, spaceId, at: Date.now() })
  }
  const landing = useLinkLog.getState().record({
    url: link.url,
    worktreeId,
    tabId: tab.id,
    created: true,
    quiet,
    before,
    reason: { clue: 'rule', rule },
    sender: link.sender,
    profile: null
  })
  settleLater(landing)
  return { landing, link }
}

/** Files every Unsorted link whose first fitting rule is one of `fresh`. */
export function fileUnsorted(fresh: ReadonlySet<string>): Filed[] {
  const routing = useLinkRouting.getState()
  const tried = triedOrder(routing.rules)
  const filed: Filed[] = []
  let shown: LinkRule | null = null
  for (const link of routing.unsorted) {
    const rule = firstMatchingRule(tried, link.url, link.sender)
    if (!rule || !fresh.has(rule.id) || rule.target.kind !== 'space') {
      continue
    }
    const done = fileOne(link, rule, rule.target.spaceId)
    if (done) {
      filed.push(done)
      shown = shown ?? rule
    }
  }
  if (shown?.target.kind === 'space' && filed.length > 0) {
    showFiled(filed, shown, shown.target.spaceId)
  }
  return filed
}

function showFiled(filed: readonly Filed[], rule: LinkRule, spaceId: string): void {
  const looks = spaceLooks(spaceId)
  showLearnedChip({
    kind: 'filed',
    what: ruleMatchText(translate, rule.match),
    count: filed.length,
    spaceName: looks?.name ?? spaceId,
    spaceColor: looks?.color ?? null,
    onUndo: () => {
      // Back in Unsorted in the order they were, newest first.
      for (const { landing, link } of filed.toReversed()) {
        undoLanding(landing, true)
        useLinkRouting.getState().addUnsorted({ url: link.url, sender: link.sender })
      }
    }
  })
}

/** Watches for new rules for the life of the window. */
export function fileUnsortedOnNewRules(): () => void {
  return useLinkRouting.subscribe((state, before) => {
    if (state.rules === before.rules || state.unsorted.length === 0) {
      return
    }
    const fresh = freshRules(state.rules, before.rules)
    if (fresh.size > 0) {
      // After the change that made the rule has finished.
      queueMicrotask(() => fileUnsorted(fresh))
    }
  })
}
