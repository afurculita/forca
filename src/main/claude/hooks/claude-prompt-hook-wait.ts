// Claude's UserPromptSubmit hook runs without waiting (async) on new Claude versions, so its
// answer is ignored. The shared agent memory answers it with what changed, so while that is on
// Orca installs it as a hook Claude waits for. Set from settings before each install.
let waits = false

export function setClaudePromptHookWaits(on: boolean): void {
  waits = on
}

export function claudePromptHookWaits(): boolean {
  return waits
}
