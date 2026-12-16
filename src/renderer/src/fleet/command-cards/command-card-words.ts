// Forca fork: the plain words a command card uses for its state and how the command ended.
import type { useTranslate } from '@/i18n/use-translate'
import type { CommandCardState } from './command-cards-model'

type Translate = ReturnType<typeof useTranslate>

export function stateWord(t: Translate, state: CommandCardState): string {
  switch (state) {
    case 'running':
      return t('fleet.commandCards.running', 'Running')
    case 'waiting':
      return t('fleet.commandCards.waiting', 'Waiting')
    case 'done':
      return t('fleet.commandCards.done', 'Done')
    case 'failed':
      return t('fleet.commandCards.failed', 'Failed')
    case 'stopped':
      return t('fleet.commandCards.stopped', 'Stopped')
    case 'ended':
      return t('fleet.commandCards.ended', 'Finished, result unknown')
  }
}

/** One plain sentence for each state, shown on hover. */
export function stateHint(t: Translate, state: CommandCardState): string {
  switch (state) {
    case 'running':
      return t(
        'fleet.commandCards.hint.running',
        'The agent started this command and it is still running.'
      )
    case 'waiting':
      return t('fleet.commandCards.hint.waiting', 'This command is paused, waiting for something.')
    case 'done':
      return t('fleet.commandCards.hint.done', 'This command finished without errors.')
    case 'failed':
      return t('fleet.commandCards.hint.failed', 'This command stopped with an error.')
    case 'stopped':
      return t('fleet.commandCards.hint.stopped', 'This command was stopped before it finished.')
    case 'ended':
      return t(
        'fleet.commandCards.hint.ended',
        'The agent stopped reporting on this command, so Forca cannot tell if it worked. Open the card to read its output.'
      )
  }
}

/** "Exit code 0" in plain words; null when the command printed no exit code. */
export function outcomeSentence(t: Translate, exitCode: number | null): string | null {
  if (exitCode === null) {
    return null
  }
  return exitCode === 0
    ? t('fleet.commandCards.exitOk', 'Finished without errors (exit code 0).')
    : t('fleet.commandCards.exitFailed', 'Failed with exit code {{code}}.', { code: exitCode })
}
