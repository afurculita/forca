/**
 * True when the live build is the only Forca on this Mac: fleet/live-cutover.sh sets
 * FORCA_LIVE_ONLY=1 in the login item, which runs the build-on-save folder (FORCA_LIVE_BUILD_DIR)
 * on the real profile. fleet/plans/live-build.md, step 2.
 */
export function isFleetLiveOnly(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.FORCA_LIVE_ONLY === '1' && Boolean(env.FORCA_LIVE_BUILD_DIR)
}
