import { ipcMain } from 'electron'
import { CHAT_NAMING_CHANNELS } from '../../../shared/fleet/chat-naming/chat-naming-style'
import { getChatNamingConfig, saveChatNamingConfig } from './chat-naming-config-store'

export function registerChatNamingIpc(): void {
  ipcMain.handle(CHAT_NAMING_CHANNELS.get, () => getChatNamingConfig())
  ipcMain.handle(CHAT_NAMING_CHANNELS.set, (_event, config: unknown) =>
    saveChatNamingConfig(config)
  )
}
