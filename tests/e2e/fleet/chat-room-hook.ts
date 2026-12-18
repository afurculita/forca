import type { Page } from '@stablyai/playwright-test'

// Forca fork only: the chip row's "Make it a room" shows from 2 open tabs, so a test turns a chat
// with one tab into a room through the hook the app exposes for e2e.

declare global {
  // oxlint-disable-next-line typescript-eslint/consistent-type-definitions -- declaration merging requires interface
  interface Window {
    __forcaChatRooms?: {
      setChatRoomMode: (chat: string, on: boolean) => void
      ownerOf: (worktreeId: string, tabId: string) => { chat: string; by: string } | null
    }
  }
}

export async function makeChatRoom(page: Page, chat: string): Promise<void> {
  await page.evaluate((key) => window.__forcaChatRooms?.setChatRoomMode(key, true), chat)
}
