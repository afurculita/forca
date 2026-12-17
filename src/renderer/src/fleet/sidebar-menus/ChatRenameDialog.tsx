import React, { useEffect, useState } from 'react'
import { useAppStore } from '@/store/index'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import { useChatRename } from './chat-rename-store'

/** "Rename…" from a sidebar chat row. An empty name clears the custom title. */
export function ChatRenameDialog(): React.JSX.Element {
  const t = useTranslate()
  const target = useChatRename((state) => state.target)
  const close = useChatRename((state) => state.close)
  const [value, setValue] = useState('')
  useEffect(() => {
    if (target) {
      setValue(target.title)
    }
  }, [target])
  const submit = (): void => {
    if (!target) {
      return
    }
    const title = value.trim()
    useAppStore.getState().setTabCustomTitle(target.tabId, title || null)
    close()
  }
  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t('fleet.chatRow.renameTitle', 'Rename chat')}</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
        >
          <Input
            autoFocus
            aria-label={t('fleet.chatRow.nameLabel', 'Chat name')}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onFocus={(event) => event.currentTarget.select()}
          />
          <DialogFooter className="mt-4">
            <Button type="button" variant="ghost" onClick={close}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button type="submit">
              {t('auto.components.sidebar.ProjectGroupNameDialog.rename', 'Rename')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
