// Forca fork: a command that ends before its terminal view starts listening has its "finished" fact
// dropped upstream. The fact router hands those to this listener first, so the sidebar's command
// cards still learn the exit code (fleet/plans/sidebar-commands.md). No imports: the router is
// low in the import graph.
type Listener = (ptyId: string, exitCode: number | null) => void

let listener: Listener | null = null

export function setUnconsumedCommandFinishedListener(next: Listener | null): void {
  listener = next
}

export function noteUnconsumedCommandFinished(batch: {
  ptyId: string
  facts: readonly { kind: string; exitCode?: number | null }[]
}): void {
  if (!listener) {
    return
  }
  for (const fact of batch.facts) {
    if (fact.kind === 'command-finished') {
      listener(batch.ptyId, fact.exitCode ?? null)
    }
  }
}
