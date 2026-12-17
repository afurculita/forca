import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import { sendMessageToAgent } from '@/lib/agent-session/messaging/agent-message-send'
import {
  hasPageCheckProblems,
  pageCheckProblems,
  pageCheckPrompt,
  type PageCheckProblems
} from '../../../../../shared/fleet/page-check-prompt'
import { pageCheckOf, setPageCheck } from './page-check-store'

// Forca fork (LOCAL-268): hands a page check to the agent, only when the person asks: a check
// sent by itself would start a turn that could trigger the next check.

/** `2 console errors · 1 failed request`, or that the page loaded fine. */
export function pageCheckSummary(t: Translate, problems: PageCheckProblems): string {
  if (!hasPageCheckProblems(problems)) {
    return t('fleet.pageCheck.clean', 'No errors after the reload')
  }
  return [
    problems.buildFailed ? t('fleet.pageCheck.buildFailed', 'Build failed') : null,
    problems.console > 0
      ? t('fleet.pageErrors.console', '{{count}} console errors', { count: problems.console })
      : null,
    problems.requests > 0
      ? t('fleet.pageErrors.requests', '{{count}} failed requests', { count: problems.requests })
      : null
  ]
    .filter(Boolean)
    .join(' · ')
}

/** Throws with a plain message when the agent could not take it. */
export async function sendPageCheck(paneKey: string): Promise<void> {
  const entry = pageCheckOf(paneKey)
  if (entry?.phase !== 'ready') {
    return
  }
  const prompt = pageCheckPrompt({
    pageId: entry.browserPageId,
    result: entry.result,
    before: entry.before
  })
  const sent = await sendMessageToAgent({
    worktreeId: entry.worktreeId,
    target: entry.target,
    prompt
  })
  if (sent.status !== 'sent' && sent.status !== 'unconfirmed') {
    throw new Error(translate('fleet.pageCheck.sendFailed', 'The agent could not take the check.'))
  }
  if (pageCheckOf(paneKey) === entry) {
    setPageCheck(paneKey, null)
  }
}

export function sendPageCheckWithToast(paneKey: string): void {
  void sendPageCheck(paneKey).catch((error: unknown) => {
    toast.error(translate('fleet.pageCheck.sendFailedTitle', 'Could not send the check'), {
      description: error instanceof Error ? error.message : undefined
    })
  })
}

/** A terminal agent has no chat to hold the card: a notice with the same button stands in. */
export function toastPageCheck(paneKey: string): void {
  const entry = pageCheckOf(paneKey)
  if (entry?.phase !== 'ready') {
    return
  }
  const problems = pageCheckProblems(entry.result)
  const show = hasPageCheckProblems(problems) ? toast.error : toast.success
  show(translate('fleet.pageCheck.title', 'Page checked after the agent’s edits'), {
    id: `forca-page-check-${paneKey}`,
    description: `${pageCheckSummary(translate, problems)} · ${entry.url}`,
    duration: 20_000,
    action: {
      label: translate('fleet.pageCheck.send', 'Send to agent'),
      onClick: () => sendPageCheckWithToast(paneKey)
    }
  })
}
