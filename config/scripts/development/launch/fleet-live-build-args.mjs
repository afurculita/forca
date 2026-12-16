// Forca fork: fleet/live.sh --build runs the built app from its own folder (FORCA_LIVE_BUILD_DIR),
// on the same profile and app bundle as `pnpm dev`, with no dev server. That folder mirrors the
// repo (fleet/live-build/builder.mjs), so it is the app's base folder.
export function electronViteArgs(forwardedRaw, forwardedExtras) {
  const liveBuildDir = process.env.FORCA_LIVE_BUILD_DIR
  return liveBuildDir
    ? ['preview', '--skipBuild', '--entry', liveBuildDir, ...forwardedRaw, '--', ...forwardedExtras]
    : ['dev', ...forwardedRaw, ...forwardedExtras]
}
