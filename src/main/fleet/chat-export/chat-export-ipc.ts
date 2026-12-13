import { randomUUID } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { BrowserWindow, dialog, ipcMain } from 'electron'
import {
  CHAT_EXPORT_CHANNELS,
  CHAT_EXPORT_EXTENSIONS,
  CHAT_EXPORT_FORMATS,
  type ChatExportFileChoice,
  type ChatExportFormat,
  type ChatExportWriteResult
} from '../../../shared/fleet/chat-export/chat-export-types'
import { chatExportFileName } from '../../../shared/fleet/chat-export/chat-export-builders'

const FILTER_NAMES: Record<ChatExportFormat, string> = { markdown: 'Markdown', json: 'JSON' }
/** A chosen file waits this long for its text; reading a very long chat takes a while. */
const CHOICE_LIFETIME_MS = 10 * 60_000

/** Paths the person picked in the save dialog, by one-use token: the renderer never names a path. */
const choices = new Map<string, { filePath: string; expiresAt: number }>()

function isFormat(value: unknown): value is ChatExportFormat {
  return CHAT_EXPORT_FORMATS.some((format) => format === value)
}

async function chooseFile(
  sender: Electron.WebContents,
  args: unknown
): Promise<ChatExportFileChoice | null> {
  if (!args || typeof args !== 'object' || !('format' in args) || !isFormat(args.format)) {
    return null
  }
  const format = args.format
  const title = 'title' in args && typeof args.title === 'string' ? args.title : ''
  const options: Electron.SaveDialogOptions = {
    title: 'Export chat',
    defaultPath: chatExportFileName(title, format),
    filters: [{ name: FILTER_NAMES[format], extensions: [CHAT_EXPORT_EXTENSIONS[format]] }]
  }
  const parent = BrowserWindow.fromWebContents(sender)
  const result = parent
    ? await dialog.showSaveDialog(parent, options)
    : await dialog.showSaveDialog(options)
  if (result.canceled || !result.filePath) {
    return null
  }
  const now = Date.now()
  for (const [token, choice] of choices) {
    if (choice.expiresAt < now) {
      choices.delete(token)
    }
  }
  const token = randomUUID()
  choices.set(token, { filePath: result.filePath, expiresAt: now + CHOICE_LIFETIME_MS })
  return { token, filePath: result.filePath }
}

async function write(token: unknown, content: unknown): Promise<ChatExportWriteResult> {
  const choice = typeof token === 'string' ? choices.get(token) : undefined
  if (typeof token === 'string') {
    choices.delete(token)
  }
  if (!choice || choice.expiresAt < Date.now()) {
    return { ok: false, error: 'The save location expired. Export the chat again.' }
  }
  if (typeof content !== 'string') {
    return { ok: false, error: 'Nothing to write.' }
  }
  try {
    await writeFile(choice.filePath, content, 'utf8')
    return { ok: true, filePath: choice.filePath }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) }
  }
}

export function registerChatExportIpc(): void {
  ipcMain.handle(CHAT_EXPORT_CHANNELS.chooseFile, (event, args: unknown) =>
    chooseFile(event.sender, args)
  )
  ipcMain.handle(CHAT_EXPORT_CHANNELS.write, (_event, token: unknown, content: unknown) =>
    write(token, content)
  )
}
