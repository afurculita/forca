import { createRelayAuthServer } from './app.js'
import { loadConfig } from './config.js'
import { SessionStore } from './session-store.js'
import { loadSigningKey } from './signing-key.js'

async function main(): Promise<void> {
  // Any missing setting or bad key stops the start here, before the port opens.
  const config = loadConfig()
  const key = await loadSigningKey(config.signingKey)
  const store = new SessionStore(config.dataDir)
  const server = createRelayAuthServer({ config, key, store })
  const orcaTokens =
    config.orcaAuthUrl && config.allowedEmails.length > 0
      ? `on for ${config.allowedEmails.length} email(s)`
      : 'off'
  server.listen(config.port, () => {
    console.log(
      `relay-auth listening on :${config.port} (issuer ${config.issuer}, key ${key.kid}, password ${config.ownerPassword ? 'on' : 'off'}, Orca tokens ${orcaTokens})`
    )
  })
  const stop = (): void => {
    server.close(() => process.exit(0))
  }
  process.on('SIGTERM', stop)
  process.on('SIGINT', stop)
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
