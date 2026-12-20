# Plan: run our own mobile Relay on the Hetzner server

Status: draft 2026-12-17. All three decisions made: own sign-in (option A), token service on
Tailscale, relay at `relay.fork.works`. The goal "Self-hosted Relay" in Forca Tasks waits for
approval.

Goal: Forca Mobile reaches the Mac from anywhere (mobile data, other Wi-Fi) through a relay we run
on our Hetzner server, deployed with Coolify. It no longer needs Orca's hosted relay
(`relay.onorca.dev`) or, if we choose, Orca's sign-in server (`login.onorca.dev`).

## What happens today

- The phone and the Mac never talk directly over Relay. Each opens a WebSocket to a relay server,
  and the relay joins the two. The frames are end-to-end encrypted (`e2eeFraming: 2` in the
  pairing offer), so the relay can't read terminals or chats.
- Forca uses Orca's relay. It must be signed in to Orca Cloud, and the account must have the
  `relay.use` flag, or Relay shows "Unavailable" or "not entitled".
- A source build (our live Forca) has no Orca Cloud address built in. `fleet/live.sh` now sets
  `ORCA_CLOUD_API_URL` and `ORCA_CLOUD_CLIENT_ID` (commit `96f420624`). Without them, the Relay
  service never starts.

## What the code already gives us

- **The relay server is open source in this repo.** `cloud/apps/relay` is under the MIT license and
  has a `Dockerfile` (built from `cloud/`, port 8080, `node apps/relay/dist/index.js`).
  - `ORCA_RELAY_ROLE=combined` runs everything in one process: the part that hands out connections
    (the director) and the part that carries traffic (the cell). It then needs no cell list and no
    director URL (`config.ts:350`).
  - With no `DATABASE_URL` it uses SQLite at `ORCA_RELAY_DATA_DIR/orca-relay.sqlite`
    (`database.ts:1605-1648`). That is fine for one box.
  - Health checks are `/health` and `/ready` (`app.ts:402, 411`). `/ready` also needs the token
    key list (JWKS) to be reachable.
- **The phone accepts any relay address.** It takes the relay URLs from the pairing QR code. It only
  checks that they are plain `https://` origins (`mobile-relay-pairing-offer.ts:49-53`). There is
  no host allowlist and no certificate pinning. **The phone app needs no change.**
- **The Mac can be pointed elsewhere with settings.** In `profile-cloud-auth-config.ts`:
  - `ORCA_RELAY_URL` changes the relay.
  - `ORCA_CLOUD_RELAY_TOKEN_URL` changes where relay tokens come from.
  - `ORCA_CLOUD_API_URL` and the other `ORCA_CLOUD_*` settings change the sign-in server.
  - Installed builds honour these too, unless the Mac is managed. Every address must be `https://`
    unless it is on the Mac itself (loopback).

## The one missing piece: relay tokens

The relay lets the Mac in only with a signed relay token. Only the Mac uses these tokens. The phone
uses the invite code from the QR instead (`credential-messages.ts:4`).

- **What the relay checks** (`relay-token-verifier.ts`):
  - an ES256 signature;
  - issuer = `ORCA_RELAY_AUTH_ISSUER`, audience = `orca-relay`;
  - the claims `sub`, `prof`, `relayHostId`, `purpose: "host-control"` and `exp` (about 5 minutes
    ahead);
  - that `relayHostId` is the first 16 characters of the sha256 of the Mac's public key
    (`host-session-registry.ts:1637`).
- **Where it gets the keys:** it fetches them from `ORCA_RELAY_JWKS_URL`. If a fetch fails, it keeps
  the last good keys for 30 minutes.
- **What the Mac does, in order:**
  1. `POST <relay-token URL>` with `Bearer <sign-in access token>` and
     `{relayHostId, hostPublicKeyB64}`. It expects exactly `{relayToken, expiresAt}` back
     (`relay-http-client.ts:30-40`).
  2. `POST <relay>/v1/assign` with that token. The relay answers with the cell URL. Combined mode
     answers with itself.
  3. It opens the WebSocket `<cell>/v1/host/control`.
- **What keeps Relay "available" on the Mac:** a signed-in session whose capabilities include
  `{"flags": {"relay.use": true}}` (`relay-auth-coordinator.ts:181-185`).

So besides the relay, we need a **small token service** that issues these tokens. Nothing in the
repo does this yet. Test code already signs valid tokens
(`cloud/apps/relay/src/edge-assignment-unavailable.test.ts:64-100`), so we can copy that.

## Sign-in options (decision 1)

| Option                      | How the Mac signs in                                                                                                                                                                                                                | Depends on Orca                                                              | Works in installed builds | Effort   |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------- | -------- |
| **A. Own sign-in** (chosen) | Our token service also answers the sign-in calls: `authorize` (browser page), `session`, `refresh` and `capabilities`. The shapes are in `profile-cloud-client.ts:62-168, 225-287`. Only our devices can reach it (see decision 2). | None                                                                         | Yes                       | Medium   |
| B. Keep Orca sign-in        | We set only `ORCA_CLOUD_RELAY_TOKEN_URL` and `ORCA_RELAY_URL`. Our token service checks the Orca token by asking Orca's `capabilities` endpoint.                                                                                    | Orca account and its `relay.use` flag still needed; only traffic moves to us | Yes                       | Small    |
| C. Dev sign-in              | `ORCA_CLOUD_DEV_AUTH=1` makes a fake 7-day session with `relay.use: true` (`profile-cloud-dev-auth.ts`). Its token is random, so our service must accept any token.                                                                 | None                                                                         | No: source builds only    | Smallest |

With A or C, Forca leaves Orca Cloud. Orca-hosted extras that need the Orca account stop: the
connector service for Slack, Linear and GitHub events, and the cloud console link. Phone push
keeps working, because it signs in with the Mac's own key, not the account (`push.onorca.dev`).

## Layout on the Hetzner server (Coolify)

Two Coolify applications in a new project, `Forca Relay`, both built from our fork
(`afurculita/forca`, branch `fleet`):

1. **`forca-relay`**: the relay itself.
   - Build: Dockerfile, base directory `cloud`, Dockerfile `apps/relay/Dockerfile`, port 8080.
   - Domain: `relay.fork.works` (decision 3). DNS needs no change: the wildcard `*.fork.works`
     already goes through the Cloudflare Tunnel "coolify-hetzner" to Coolify's proxy. Today the
     name returns 503 because no app has it yet. Cloudflare holds the certificate and passes
     WebSockets through. Set the Coolify domain the same way as the other `fork.works` apps behind
     the tunnel.
   - Cloudflare closes a WebSocket after about 100 seconds with no traffic. Step 1 checks that the
     relay's keep-alive pings are more frequent than that.
   - Health check: `/ready`.
   - Storage: a persistent volume at `/data`, with `ORCA_RELAY_DATA_DIR=/data`.
   - Settings:
     - `ORCA_RELAY_ROLE=combined`
     - `ORCA_RELAY_PUBLIC_URL` and `ORCA_RELAY_CELL_URL` = `https://relay.fork.works`
     - `ORCA_RELAY_AUTH_ISSUER` = the token service's https origin
     - `ORCA_RELAY_JWKS_URL` = its key list, reached inside Coolify's network
     - `ORCA_RELAY_ASSIGNMENT_SIGNING_KEY`: a random secret of 32 bytes or more
       (`openssl rand -base64 48`)
     - `ORCA_RELAY_ADMIN_AUDIENCE` and `ORCA_RELAY_DEPLOY_SERVICE_ACCOUNT`: required, but they only
       guard Google admin routes we won't use, so placeholders are fine (`https://relay.invalid`,
       `none@relay.invalid`).
     - `ORCA_RELAY_REGION` stays at its default `us-central1`. It is only a label; the code knows
       just `us-central1` and `asia-east2`.
   - Don't set `K_SERVICE`. That would turn on Google Cloud metadata calls.
2. **`forca-relay-auth`**: the new token service. It is a small Node app in `fleet/relay-auth/`, our
   own folder, so upstream syncs never touch it.
   - It serves the key list (`/.well-known/jwks.json`) and `POST /v1/desktop/auth/relay-token`.
   - With option A it also serves `authorize`, `session`, `refresh` and `capabilities`.
   - It keeps its ES256 private key as a Coolify secret.
   - It has no public domain, so it stays out of the `fork.works` wildcard. The relay reaches it
     inside Coolify's network. The Mac reaches it over Tailscale (decision 2): `tailscale serve` on
     the server gives it an https `fleet-orca.<tailnet>.ts.net` address. Forca refuses plain http
     for any address that isn't on the Mac itself.

The phone only ever talks to `forca-relay`, over its public domain. That is the point: the phone
doesn't need Tailscale.

## Steps

1. **Relay up on Coolify, nothing else changed.** Deploy `forca-relay` with a throwaway token key.
   Check that `/health` returns OK, `/v1/regions` answers, and the logs show no Google metadata
   calls. Also check what is kept in the SQLite file and whether losing it means pairing the phone
   again.
2. **Token service.** Build `fleet/relay-auth/` with the endpoints for the chosen option, and copy
   the signing from the test code. Unit tests:
   - a token it issues passes the relay's own verifier;
   - a wrong `relayHostId` is refused;
   - the reply has exactly `{relayToken, expiresAt}`.
     Deploy it as `forca-relay-auth`, then check that `/ready` on the relay turns green.
3. **Point Forca at it.** In `fleet/live.sh`, set `ORCA_RELAY_URL` and the `ORCA_CLOUD_*` values
   for the chosen option, then restart the launcher. With option A, sign in once from Settings; it
   opens our page. On the pairing screen, Relay should show as available and name our relay.
4. **Phone test on mobile data, Wi-Fi off:**
   - pair with Relay only;
   - open a terminal and a chat, and type in both;
   - put the Mac to sleep and wake it, and check the phone reconnects;
   - stay connected past 5 minutes, to prove token renewal works;
   - quit and reopen Forca.
     An e2e test can cover the Mac side with a local relay and token service. The phone side is a
     manual check.
5. **Keep it in step with Forca.** Coolify redeploys both apps on every push to `fleet`, so the
   relay always runs the same code as the Forca build. After an upstream sync changes
   `cloud/packages/relay-contract`, run step 4 again.
6. **Later, optional:** a Settings choice, "Relay server: Orca / My server, address …", instead of
   launcher settings. This would let installed builds switch without the command line.

## Risks

- **Contract drift.** Upstream changes the relay and the desktop together. If the relay on Hetzner
  lags behind the Forca build, pairing can break. Step 5's auto-deploy avoids this.
- **The token service is a door.** Anyone who can get a relay token can register a host. They still
  can't read our traffic (it is end-to-end encrypted), but they could use our relay. Keeping the
  token service on Tailscale only closes that door.
- **One box, one region.** If the Hetzner server is down, Relay is down. LAN and Tailscale pairing
  still work.

## Decisions

1. **Sign-in: decided 2026-12-17, option A.** Our token service does the sign-in itself, with no
   dependency on Orca. Forca leaves Orca Cloud for sign-in.
2. **Tailscale: yes, checked 2026-12-17.** The Coolify server is `fleet-orca` (100.102.31.44) on
   our tailnet; Coolify answers on that address. The token service stays private on Tailscale.
3. **Relay domain: `relay.fork.works`**, decided 2026-12-17. It is already covered by the
   `*.fork.works` tunnel record.

## Step 1 results (2026-12-17, LOCAL-344)

- Coolify project `Forca Relay` (`2fu6i5f2gffftrsgev5ebuzh`), app `forca-relay`
  (`54vvmryaab9swztkgctetocp`). Built from public `stablyai/orca` at `1744fa683`, base `/cloud`,
  Dockerfile `apps/relay/Dockerfile`, port 8080, domain `https://relay.fork.works`, health check
  `/health`.
- Storage: the image runs as user `node`, and a fresh volume at `/data` is owned by root, so SQLite
  could not open its file. The volume is mounted at `/home/node` instead (Docker gives it the
  `node` owner), with `ORCA_RELAY_DATA_DIR=/home/node/relay`.
- `/health` 200 `{"ok":true,...}`. `/ready` 503 `{"error":"dependency_unavailable"}` (log:
  `jwks_fetch_failed`), as expected until the token service exists. `/v1/regions` 200
  `{"v":1,"regions":[]}`: it lists only cells marked ready, so it fills once `/ready` is green.
  `POST /v1/assign` without a token gives 401. Logs show no Google metadata calls; 0 restarts.
- `ORCA_RELAY_AUTH_ISSUER` and `ORCA_RELAY_JWKS_URL` are placeholders; LOCAL-346 replaces them.
- Keep-alive: on the Mac's control socket the relay sends a JSON `ping` every 15 s and closes after
  75 s with no `pong`, well under Cloudflare's ~100 s. The relay sends nothing on phone sockets;
  the phone itself sends a liveness probe (through to the Mac) after 20 s of quiet, so a
  foreground phone socket stays busy too.
- SQLite keeps invites, each phone's relay credential (`relay_devices`, hashed), connection
  records, host-to-cell assignments and audit rows. Losing the file voids every phone's relay
  credential: the phone must pair again, or get a new relay credential over a direct (same
  network) link to the Mac. So the volume must be kept.

## Step 2 results (2026-12-17, LOCAL-345)

- `fleet/relay-auth/`: a standalone Node + TypeScript service (`jose` only at runtime, own
  `package-lock.json`, Dockerfile on port 8080). It serves the key list, `relay-token`, and the
  whole option A sign-in: `authorize` (one-click page, or `OWNER_PASSWORD` when set), `session`,
  `refresh`, `capabilities` (`relay.use: true`), plus `profile`, `org` and `logout`. Sessions keep
  only token hashes, in `DATA_DIR/relay-auth-sessions.json`. Settings are in its README.
- Tests (15 pass) start the real service and drive it with Forca's own code: the PKCE flow
  (`beginOrcaCloudPkceFlow`), `exchangeOrcaCloudAuthCode`, `refreshOrcaCloudSession`,
  `refreshOrcaCloudCapabilities`, `revokeOrcaCloudSession` and `exchangeRelayAuthorization`. The
  issued relay token passes the relay's own `createRelayTokenVerifier`, which reads the key list
  over HTTP. A wrong `relayHostId` gets 403; the relay-token reply has exactly
  `{relayToken, expiresAt}`.
- The image creates `/data` owned by `node`, so a fresh Coolify volume at `/data` is writable
  (the problem step 1 hit). The service also writes its file at start, so an unwritable folder
  stops it at once.
- Left for LOCAL-346/348: deploy as `forca-relay-auth` with `SIGNING_KEY` as a secret, `ISSUER` =
  its `tailscale serve` https address, and a volume at `/data`; set the relay's
  `ORCA_RELAY_AUTH_ISSUER` to the same origin and `ORCA_RELAY_JWKS_URL` to the key list inside
  Coolify's network; check `/ready` turns green; then step 3 sets `ORCA_CLOUD_API_URL`,
  `ORCA_CLOUD_CLIENT_ID=forca-desktop` and `ORCA_RELAY_URL` in `fleet/live.sh`.

## Step 3 results (2026-12-17, LOCAL-346)

- Coolify app `forca-relay-auth` (`ydxnaf7hbwhl4zyqkmujpnkk`) in project `Forca Relay`, built from
  `afurculita/forca` branch `fleet` (GitHub app source), base `/fleet/relay-auth`, its
  `Dockerfile`, port 8080. No domain. The port is published only on the server's loopback,
  `127.0.0.1:18471`. Volume `forca-relay-auth-data` at `/data` (owned by `node`, session file
  written). `SIGNING_KEY` is a Coolify secret (shown once, made with `generate-key.mjs`).
  `ISSUER=https://fleet-orca.tailfdcb79.ts.net`, `CLIENT_ID=forca-desktop`.
- The relay reaches it on the `coolify` Docker network through the fixed network alias
  `forca-relay-auth` (the container name has a deploy timestamp, so it changes):
  `ORCA_RELAY_JWKS_URL=http://forca-relay-auth:8080/.well-known/jwks.json`,
  `ORCA_RELAY_AUTH_ISSUER=https://fleet-orca.tailfdcb79.ts.net`.
- Relay checks: `/health` 200, `/ready` 200 `{"ok":true}`. `/v1/regions` stays
  `{"v":1,"regions":[]}`: only `director` cells send heartbeats, so a `combined` relay never lists a
  region. That is harmless: placement skips the heartbeat check outside `director` mode, and the
  Mac treats an empty list as "no region hint". End to end from inside the server: sign-in page,
  approve, `session` (relay.use true), `relay-token` (exactly `{relayToken, expiresAt}`) and
  `POST https://relay.fork.works/v1/assign` 200 with `cellUrl` `https://relay.fork.works`.
- Not public: `188.40.67.182:18471` and `:443` do not answer, and `forca-relay-auth`,
  `relay-auth` and the app uuid under `fork.works` give Coolify's 503 "no app" page.
- Tailscale: Serve and HTTPS certificates were turned on for the tailnet (admin console, one time),
  then on `fleet-orca`: `tailscale serve --bg --yes --https=443 http://127.0.0.1:18471` (kept
  across restarts; Let's Encrypt certificate). From the Mac: `/health` 200 and
  `/.well-known/jwks.json` 200 at `https://fleet-orca.tailfdcb79.ts.net`; `capabilities` without a
  token 401.
- `fleet/live.sh` now sets `ORCA_CLOUD_API_URL=https://fleet-orca.tailfdcb79.ts.net`,
  `ORCA_CLOUD_CLIENT_ID=forca-desktop` and `ORCA_RELAY_URL=https://relay.fork.works`. After a
  launcher restart: Settings, sign in once (our one-click page opens in the browser), then the
  pairing screen shows Relay as available.

## Step 5 results (2026-12-17, LOCAL-348)

- `forca-relay` now builds from `afurculita/forca` branch `fleet` through the same GitHub App source
  as `forca-relay-auth` (`old-fashioned-orangutan`), commit `HEAD`. Base `/cloud`, Dockerfile
  `apps/relay/Dockerfile`, env vars, the volume at `/home/node` and `https://relay.fork.works` are
  unchanged. `cloud/` on `fleet` was identical to the old pin `1744fa683`, so the code did not
  change.
- Auto-deploy on push is on for both apps, with watch paths: `forca-relay` watches `cloud/**`,
  `forca-relay-auth` watches `fleet/relay-auth/**`. Coolify gets pushes from the GitHub App's
  webhook (no repo webhook, no new GitHub permissions); `forca-relay-auth` already redeployed this
  way on the 16:55 push. Coolify matches a push by the GitHub repo id, which the API cannot set; the
  first deploy from the new source filled it in (`1491470304`).
- Hand deploy at `4a07d244e`: new container 17:16:22, `listening on https://relay.fork.works`;
  `assignment granted lane=sticky hinted=true host=83fe26218378 cell=combined` at 17:16:34; then
  metrics with `"controls":1`. `/health` 200, `/ready` 200 `{"ok":true}`. The SQLite file (made
  11:06) stayed on the same volume, with both phone credentials (`relay_devices` = 2).
- To see auto-deploy work: push a commit to `fleet` that touches `cloud/` (or `fleet/relay-auth/`).
  Coolify's deployment list for that app shows a new webhook deployment at that commit, and the
  container image tag becomes the new commit. A push that touches neither starts no deploy.

## Step 6 results (2026-12-17, LOCAL-349)

- Settings → Mobile → **Relay server**: "Orca" (login.onorca.dev, client `orca-desktop`,
  relay.onorca.dev) or "My server" (a Sign-in server and a Relay server the user types; client
  `forca-desktop`). Code: `src/main/fleet/relay-server/`, `src/shared/fleet/relay-server.ts`,
  `src/renderer/src/fleet/settings/relay-server/`.
- The choice is saved in `fleet-relay-server.json` in the app's user data. A saved choice wins over
  `ORCA_CLOUD_*` and `ORCA_RELAY_URL`; with no saved choice nothing changes (launch settings, then
  the build's defaults). The form starts from the servers in use, so on our Mac it shows the
  `fleet/live.sh` addresses as "from launch settings" until saved.
- Addresses must be https origins (plain http only for localhost, and only in source builds). The
  form says what is wrong next to each field; main checks again.
- A switch applies live: it signs out first (so the old server gets the revoke), saves, then stops
  the relay host and starts a new one, which reads the new servers. The Settings row then asks to
  sign in again. A packaged, managed Mac keeps Orca's servers and shows the switch disabled.
- Not covered: orcad and `orca serve` on other machines still use only launch settings. The Orca
  connector service (Slack, Linear, GitHub events) is not restarted by a switch; it needs an Orca
  account anyway.

## Change 2026-12-20: Orca sign-in with our relay (close to option B)

- The Mac signs in with Orca again (`login.onorca.dev`, client `orca-desktop`), so Orca's
  connector and push work. Relay traffic still goes through `relay.fork.works`, and relay tokens
  still come from `forca-relay-auth`, which now also accepts Orca access tokens for emails on its
  `ALLOWED_EMAILS` (it checks them with Orca's `capabilities` call; `ORCA_AUTH_URL` sets where).
  The relay itself did not change: it still trusts only relay-auth's key.
- Unlike option B as first written, Orca's own `relay.use` flag is not needed by relay-auth: it
  answers `relay.use: true` itself. But the Mac still reads `relay.use` from Orca's capabilities
  (`relay-auth-context.ts`), so the Orca account must have Relay turned on.
- Settings → Mobile → Relay server: a third choice, "Orca sign-in, my relay" (a Relay server and
  a Token service address). Only a new sign-in server signs you out now; a new relay or token
  service keeps the sign-in and just restarts the relay host. `fleet/live.sh` starts in this mode.
- Our own sign-in (option A) still works and stays as a fallback.

| Part                  | Who runs it                                |
| --------------------- | ------------------------------------------ |
| Relay                 | Us (`relay.fork.works`)                    |
| Relay tokens          | Us (`forca-relay-auth`, Tailscale `:8443`) |
| Artifacts             | Us (`share.fork.works`)                    |
| Sign-in               | Orca (`login.onorca.dev`)                  |
| Push, connector, bots | Orca                                       |

## Incident 2026-12-18: every fork.works site down after a reboot

- The server rebooted at 03:32. `tailscale serve --https=443` (the token service's Tailscale
  address) came up first and held port 443 on the Tailscale interface, so Coolify's proxy could not
  bind `0.0.0.0:443` ("address already in use"), exited with 255 and stayed down. Every site behind
  the proxy, the relay included, returned 502 for about 5 hours.
- Fix: `tailscale serve --https=443 off`, `docker start coolify-proxy`, and the token service is now
  served on `https://fleet-orca.tailfdcb79.ts.net:8443`. Its `ISSUER` stays the origin without the
  port: it is only the token's `iss` label, matched by the relay's `ORCA_RELAY_AUTH_ISSUER`, so
  neither had to change. `fleet/live.sh` and the Settings "My server" sign-in address use `:8443`.
- Rule: never run `tailscale serve` on 80 or 443 on the Coolify server.
