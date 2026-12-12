import { app } from 'electron'

/** `fleet/build.sh` stamps every fork build with a version like `1.4.309-fleet.<time>.<commit>`. */
const FLEET_VERSION_MARK = '-fleet.'

/**
 * Fleet fork of Orca (afurculita/forca, branch `fleet`). This file never exists upstream.
 *
 * Why: the fork installs over the official Orca with the same app id, so the official
 * updater would replace the fork with an official release. The updater's call sites ask
 * this function instead of `app.isPackaged`, so a fork build takes the same "no updates"
 * path an unpackaged dev build takes. Upstream changes arrive through `fleet/sync.sh` and
 * `fleet/build.sh` instead.
 *
 * The check reads the version mark (not a constant) so upstream's updater tests, which
 * pretend to be a packaged official build, keep passing in the fork.
 */
export function isOfficialUpdaterEnabled(): boolean {
  return app.isPackaged && !app.getVersion().includes(FLEET_VERSION_MARK)
}
