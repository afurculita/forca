import { createArtifactsServer } from './app.js'
import { createTokenCheck } from './auth.js'
import { loadConfig } from './config.js'
import { ArtifactStore } from './store.js'

const DAY_MS = 24 * 60 * 60 * 1000
const SWEEP_MS = 60 * 60 * 1000

function main(): void {
  // A bad setting or a data folder it cannot write stops the start here, before the port opens.
  const config = loadConfig()
  const store = new ArtifactStore(config.dataDir, config.retentionDays * DAY_MS)
  const server = createArtifactsServer({
    config,
    store,
    checkToken: createTokenCheck(config.authUrl)
  })
  const sweep = (): void => {
    store.sweep(config.purgeAfterDays * DAY_MS).catch((error: unknown) => {
      console.error('artifacts sweep failed', error)
    })
  }
  sweep()
  const timer = setInterval(sweep, SWEEP_MS)
  timer.unref()
  server.listen(config.port, () => {
    console.log(
      `artifacts-server listening on :${config.port} (public ${config.publicUrl}, auth ${config.authUrl})`
    )
  })
  const stop = (): void => {
    server.close(() => process.exit(0))
  }
  process.on('SIGTERM', stop)
  process.on('SIGINT', stop)
}

try {
  main()
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}
