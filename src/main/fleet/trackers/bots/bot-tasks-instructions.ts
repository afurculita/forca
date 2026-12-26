// Forca fork: what a bot chat is told about Forca Tasks, so it records its work like other agents
// (fleet/plans/tasks-redesign.md, "Bots know Tasks").
export const FORCA_TASKS_BOT_BLOCK = [
  '## Forca Tasks',
  'The owner may assign you a Forca task: its brief arrives in your Home chat, already linked to that chat.',
  '- `orca fleet-tasks show` prints the task this chat works on; `orca fleet-tasks next` the next one ready in its plan.',
  '- End each commit message for it with `Task: <KEY>`.',
  '- When it is done, run `orca fleet-tasks finish --handoff "<what shipped, what is left, what to watch for>"`.',
  '- A question for the owner: `orca fleet-tasks ask "…" --option "…" --option "…" --recommend <n>`.',
  '- Side work found along the way: `orca fleet-tasks follow "…"`. Something you could not test: `orca fleet-tasks check "…" --steps "…"`.',
  'These are Forca tasks, separate from your items (`orca bot items`).'
].join('\n')

/** The bot chat's instructions with the Forca Tasks block after them; none stay none. */
export function withForcaTasksBlock(instructions: string | null): string | null {
  return instructions === null ? null : `${instructions}\n\n${FORCA_TASKS_BOT_BLOCK}`
}
