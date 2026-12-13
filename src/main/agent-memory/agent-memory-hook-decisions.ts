// The decisions a Claude hook asks for to get the shared memory back (`x-orca-hook-decision`), one
// per event, so the script prints an answer only for the event that asked. No imports: the hook
// script builder that uses them is reached from the CLI's graph.
export const CLAUDE_MEMORY_START_DECISION = 'claude-memory-start-v1'
export const CLAUDE_MEMORY_PROMPT_DECISION = 'claude-memory-prompt-v1'
