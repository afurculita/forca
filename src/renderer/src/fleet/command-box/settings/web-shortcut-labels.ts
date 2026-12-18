import type { Translate } from '@/i18n/use-translate'
import type { WebShortcutOpensIn, WebShortcutProblem } from '../web-shortcuts'

export function opensInLabel(t: Translate, opensIn: WebShortcutOpensIn): string {
  switch (opensIn) {
    case 'video':
      return t('fleet.commandBox.opensInVideo', 'Video panel')
    case 'reading':
      return t('fleet.commandBox.opensInReading', 'Reading mode')
    default:
      return t('fleet.commandBox.opensInPage', 'New page')
  }
}

export function problemLabel(t: Translate, problem: WebShortcutProblem): string {
  switch (problem) {
    case 'keyword-empty':
      return t('fleet.commandBox.problemKeywordEmpty', 'Type a keyword.')
    case 'keyword-space':
      return t('fleet.commandBox.problemKeywordSpace', 'A keyword is one word, with no spaces.')
    case 'keyword-sigil':
      return t(
        'fleet.commandBox.problemKeywordSigil',
        'A keyword can’t start with / @ # ! or =, because those start other jobs in the box.'
      )
    case 'keyword-taken':
      return t(
        'fleet.commandBox.problemKeywordTaken',
        'Another shortcut in the same place already uses this keyword.'
      )
    case 'name-empty':
      return t('fleet.commandBox.problemNameEmpty', 'Give it a name.')
    case 'url-invalid':
      return t(
        'fleet.commandBox.problemUrlInvalid',
        'Use a web address that starts with https:// or http://.'
      )
    case 'url-no-slot':
      return t(
        'fleet.commandBox.problemUrlNoSlot',
        'Put %s in the address where the search words go.'
      )
  }
}
