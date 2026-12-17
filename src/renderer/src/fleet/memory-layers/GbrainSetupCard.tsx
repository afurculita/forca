// Forca fork: Settings → Memory's one click for GBrain. Orca installs what's missing (Bun, GBrain,
// a brain), adds its MCP server and connects it with Recall and Mirror on, for You only.
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { memoryLayersRpc } from './memory-layers-rpc'

/** Runs the setup with the flag on; module level because React Compiler skips try/finally. */
async function whileSettingUp(
  setSettingUp: (settingUp: boolean) => void,
  work: () => Promise<void>
): Promise<void> {
  setSettingUp(true)
  try {
    await work()
  } finally {
    setSettingUp(false)
  }
}

export function GbrainSetupCard({
  busy,
  run
}: {
  busy: boolean
  run: (work: () => Promise<unknown>) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [settingUp, setSettingUp] = useState(false)
  return (
    <div className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2 text-xs">
      <div className="flex flex-col gap-0.5">
        <span className="font-medium text-foreground">
          {t('settings.memory.layers.gbrain.title', 'GBrain: a private brain on this computer')}
        </span>
        <span className="text-muted-foreground">
          {settingUp
            ? t(
                'settings.memory.layers.gbrain.working',
                'Setting up GBrain. The first time takes a few minutes.'
              )
            : t(
                'settings.memory.layers.gbrain.intro',
                'One click installs GBrain (and Bun, if needed), creates the brain and connects it. Searches also look in GBrain, and your own facts are copied there. Nothing leaves this computer.'
              )}
        </span>
      </div>
      <Button
        size="xs"
        variant="outline"
        disabled={busy}
        onClick={() =>
          run(() =>
            whileSettingUp(setSettingUp, async () => {
              await memoryLayersRpc.setupGbrain()
              toast.success(
                t('settings.memory.layers.gbrain.ready', 'GBrain is set up and connected.')
              )
            })
          )
        }
      >
        {settingUp
          ? t('settings.memory.layers.gbrain.settingUp', 'Setting up…')
          : t('settings.memory.layers.gbrain.setUp', 'Set up GBrain')}
      </Button>
    </div>
  )
}
