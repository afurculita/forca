/** Forca fork: "Export chat" saves a native chat as Markdown or JSON. */

export const CHAT_EXPORT_FORMATS = ['markdown', 'json'] as const
export type ChatExportFormat = (typeof CHAT_EXPORT_FORMATS)[number]

export const CHAT_EXPORT_EXTENSIONS: Record<ChatExportFormat, string> = {
  markdown: 'md',
  json: 'json'
}

/** One row of an exported chat. The JSON file keeps these as they are, so the shape is stable. */
export type ChatExportItem =
  | { type: 'message'; role: 'user' | 'assistant'; text: string; at: number; from?: string }
  | { type: 'tool'; name: string; summary: string; status: string; at: number }
  | { type: 'files-changed'; paths: string[]; at: number }
  | {
      type: 'approval'
      title: string
      /** The option the person picked; null when the request was cancelled or is still open. */
      answer: string | null
      status: string
      at: number
    }
  | { type: 'question'; question: string; answer: string | null; status: string; at: number }

export type ChatExportDocument = {
  title: string
  agent: string
  exportedAt: number
  items: ChatExportItem[]
}

/** Version 1 of the JSON file. A new field may be added; a change to an old one bumps `version`. */
export type ChatExportJson = {
  version: 1
  title: string
  agent: string
  exportedAt: string
  items: ChatExportJsonItem[]
}

/** Each row with its time as an ISO string; distributes so every row keeps its own fields. */
export type ChatExportJsonItem = ChatExportItem extends infer Item
  ? Item extends ChatExportItem
    ? Omit<Item, 'at'> & { at: string }
    : never
  : never

export type ChatExportFileChoice = { token: string; filePath: string }

export type ChatExportWriteResult = { ok: true; filePath: string } | { ok: false; error: string }

export type ChatExportApi = {
  /** Shows the save dialog. Null when the person cancels. */
  chooseFile: (args: {
    title: string
    format: ChatExportFormat
  }) => Promise<ChatExportFileChoice | null>
  /** Writes the text to the file the dialog returned the token for. Each token works once. */
  write: (token: string, content: string) => Promise<ChatExportWriteResult>
}

export const CHAT_EXPORT_CHANNELS = {
  chooseFile: 'fleet:chatExport:chooseFile',
  write: 'fleet:chatExport:write'
} as const
