import { Play, SquareTerminal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { useTranslate } from '@/i18n/use-translate'
import { closeReplay, replayInTerminal, useReplayPromptFor } from './curl-replay'

// Forca fork (LOCAL-275): shows the curl command before it reaches a terminal. Typing it lets the
// person read and change it first; running it needs this second click.

export function TabReplayDialog({ browserPageId }: { browserPageId: string }): React.JSX.Element {
  const t = useTranslate()
  const prompt = useReplayPromptFor(browserPageId)
  const send = (run: boolean): void => {
    if (prompt) {
      closeReplay()
      void replayInTerminal(prompt.browserPageId, prompt.command, run)
    }
  }
  return (
    <Dialog open={prompt !== null} onOpenChange={(next) => !next && closeReplay()}>
      <DialogContent className="sm:max-w-2xl" data-forca-tab-replay-dialog="">
        <DialogHeader>
          <DialogTitle>{t('fleet.tabReplay.title', 'Replay in a terminal')}</DialogTitle>
          <DialogDescription>
            {t(
              'fleet.tabReplay.body',
              'A new terminal opens in this tab’s workspace. Type the command to check or change it before you press Enter, or run it now.'
            )}
          </DialogDescription>
        </DialogHeader>
        <Textarea
          variant="code"
          className="max-h-60 min-h-24"
          readOnly
          value={prompt?.command ?? ''}
          aria-label={t('fleet.tabReplay.command', 'Command')}
        />
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={closeReplay}>
            {t('fleet.tabReplay.cancel', 'Cancel')}
          </Button>
          <Button type="button" variant="outline" onClick={() => send(false)}>
            <SquareTerminal />
            {t('fleet.tabReplay.type', 'Type in terminal')}
          </Button>
          <Button type="button" onClick={() => send(true)}>
            <Play />
            {t('fleet.tabReplay.run', 'Run')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
