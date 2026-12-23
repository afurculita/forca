// Forca fork (FOR-423): what following a forca:// URL did, and the short note shown when the place
// it names is gone (fleet/plans/forca-urls.md, rule 5).
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import type { ForcaTargetKind } from '../../../../shared/fleet/forca-url/forca-url-types'

export type NavigateOutcome =
  | { kind: 'opened' }
  | { kind: 'gone'; what: ForcaTargetKind }
  | { kind: 'invalid' }

export const OPENED: NavigateOutcome = { kind: 'opened' }

/** Gone, without a note: the opener already told the person why. */
export function goneQuietly(what: ForcaTargetKind): NavigateOutcome {
  return { kind: 'gone', what }
}

function goneText(what: ForcaTargetKind): string {
  switch (what) {
    case 'chat':
      return translate('fleet.forcaUrl.chatGone', 'This chat is gone')
    case 'terminal':
      return translate('fleet.forcaUrl.terminalClosed', 'This terminal is closed')
    case 'task':
    case 'task-ref':
      return translate('fleet.forcaUrl.taskGone', 'This task is gone')
    case 'workspace':
      return translate('fleet.forcaUrl.workspaceGone', 'This workspace is gone')
    case 'thread':
      return translate('fleet.forcaUrl.threadGone', 'This thread is gone')
    case 'project':
      return translate('fleet.forcaUrl.projectGone', 'This project is not in Forca')
    case 'file':
      return translate('fleet.forcaUrl.fileGone', 'This file is gone')
    case 'newtab':
      return translate('fleet.forcaUrl.noWorkspace', 'Open a workspace first')
    case 'settings':
    case 'tasks':
    case 'memory':
    case 'focus':
    case 'page':
    case 'bot':
    case 'call':
    case 'web':
      return translate('fleet.forcaUrl.placeGone', 'This place is gone')
  }
}

/** Gone, with a short note saying so. `text` replaces the kind's usual note. */
export function gone(what: ForcaTargetKind, text?: string): NavigateOutcome {
  toast.info(text ?? goneText(what))
  return { kind: 'gone', what }
}

export function invalid(): NavigateOutcome {
  toast.info(translate('fleet.forcaUrl.invalid', 'This link doesn’t go anywhere in Forca'))
  return { kind: 'invalid' }
}
