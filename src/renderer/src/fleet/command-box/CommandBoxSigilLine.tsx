// Forca fork (fleet/plans/command-box.md, step 2): the muted line in the Start box that lists the
// sigils; the one in use lights up. `@` joins it with the chat input (step 3).
import React from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { Translate } from '@/i18n/use-translate'
import type { CommandBoxQuery } from './command-box-query'

type SigilMode = 'command' | 'task' | 'run' | 'calc' | 'web'

const SIGILS: readonly { mark: string; mode: SigilMode }[] = [
  { mark: '/', mode: 'command' },
  { mark: '#', mode: 'task' },
  { mark: '!', mode: 'run' },
  { mark: '=', mode: 'calc' },
  { mark: 'g␣', mode: 'web' }
]

function sigilLabel(t: Translate, mode: SigilMode): string {
  switch (mode) {
    case 'command':
      return t('fleet.commandBox.sigil.commands', 'commands')
    case 'task':
      return t('fleet.commandBox.sigil.tasks', 'tasks')
    case 'run':
      return t('fleet.commandBox.sigil.run', 'run')
    case 'calc':
      return t('fleet.commandBox.sigil.sum', 'calc')
    case 'web':
      return t('fleet.commandBox.sigil.web', 'web')
  }
}

export function CommandBoxSigilLine({
  mode
}: {
  mode: CommandBoxQuery['mode']
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <div
      className="flex shrink-0 flex-wrap gap-x-2.5 gap-y-0.5 px-2.5 py-1 text-[11px] text-muted-foreground"
      data-testid="command-box-sigils"
    >
      {SIGILS.map((sigil) => (
        <span
          key={sigil.mark}
          data-on={sigil.mode === mode ? '' : undefined}
          className={cn(sigil.mode === mode && 'text-foreground')}
        >
          <b className={cn('font-mono font-semibold', sigil.mode === mode && 'text-primary')}>
            {sigil.mark}
          </b>{' '}
          {sigilLabel(t, sigil.mode)}
        </span>
      ))}
    </div>
  )
}
