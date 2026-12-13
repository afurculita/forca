/**
 * Forca fork. This file never exists upstream.
 *
 * Why: `fleet/live.sh` runs Forca from source with `pnpm dev --watch`, so agents can change
 * Forca while working in it. Watch restarts and Ctrl+C end in a normal quit, which already
 * keeps the terminal daemon running. But when the dev tool dies suddenly (its terminal
 * window is closed, or it crashes), upstream treats that as a dev stop and shuts the daemon
 * down, which kills every terminal and agent.
 *
 * With `ORCA_DEV_KEEP_TERMINALS=1`, a dev stop leaves the daemon running, as a normal quit
 * does. The next run reconnects to it, so terminals and agents keep running.
 */
export function shouldStopTerminalDaemonOnQuit(
  devParentShutdown: boolean,
  env: NodeJS.ProcessEnv = process.env
): boolean {
  return devParentShutdown && env.ORCA_DEV_KEEP_TERMINALS !== '1'
}
