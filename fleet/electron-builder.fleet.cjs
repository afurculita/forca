// Forca fork: fleet/build.sh's electron-builder config. The same as upstream's, but it writes the
// app to FLEET_BUILDER_OUTPUT (outside the repo), never to dist/. A Forca opened from
// dist/mac-arm64 keeps its files locked, and a build into the same folder then fails to copy or
// sign (EIO, "Operation not permitted").
const base = require('../config/electron-builder.config.cjs')

const output = process.env.FLEET_BUILDER_OUTPUT
if (!output) {
  throw new Error('fleet/electron-builder.fleet.cjs: set FLEET_BUILDER_OUTPUT')
}

// forca:// links (fleet/plans/forca-urls.md): macOS reads the scheme from the built Info.plist.
const protocols = [...base.protocols, { name: 'Forca', schemes: ['forca'] }]

module.exports = { ...base, directories: { ...base.directories, output }, protocols }
