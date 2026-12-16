// Forca fork: text the person typed and has not saved yet (a note being edited, a fact in an add
// box), kept outside the components so leaving a view or searching never loses it. Cleared only
// after a save the memory confirmed, or when the person cancels.
const drafts = new Map<string, string>()

export function memoryDraft(key: string): string | undefined {
  return drafts.get(key)
}

export function keepMemoryDraft(key: string, text: string): void {
  drafts.set(key, text)
}

export function dropMemoryDraft(key: string): void {
  drafts.delete(key)
}

export function hasMemoryDraft(key: string): boolean {
  return drafts.has(key)
}
