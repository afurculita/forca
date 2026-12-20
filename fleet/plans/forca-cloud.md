# Forca Cloud: our own hosted services on Coolify

Status: started 2026-12-20. Feature goal "Forca Cloud" (`g-4b15b45d`) in Forca Tasks. The user asked
for all four parts: rename, Artifacts, push gateway, connector. Share links are public.

Goal: Forca needs nothing from Orca's hosted servers (`*.onorca.dev`, `connector.orca.dev`). Every
service runs on the Hetzner server, deployed with Coolify, in the Coolify project **Forca Cloud**
(`2fu6i5f2gffftrsgev5ebuzh`, renamed from "Forca Relay" on 2026-12-20).

## Change 2026-12-20: sign in with Orca again, keep our relay and share server

The user approved this. Orca's connector (Slack, Linear, GitHub) needs a connector token that only
Orca's sign-in server can make, and Orca's push needs an Orca sign-in too. So Forca signs in with
Orca again (`login.onorca.dev`, client `orca-desktop`), and keeps our own relay and Artifacts
server.

- `fleet/relay-auth` now also accepts Orca access tokens on `relay-token` and `capabilities`. It
  asks Orca's `POST /v1/desktop/auth/capabilities` who the token belongs to (kept 60 s by token
  hash) and accepts it only if the email is on `ALLOWED_EMAILS` (empty refuses all Orca tokens).
  `ORCA_AUTH_URL` (default `https://login.onorca.dev`; empty turns it off) says where Orca is.
  Relay tokens carry the Orca user id (`sub`) and profile id (`prof`). Capabilities answer with
  the Orca profile and our own `relay.use: true`.
- The Artifacts server needs no change: it asks relay-auth's `capabilities`, which now answers for
  Orca tokens too, so the owner of a share is the Orca profile id.
- Mac: Settings → Mobile → Relay server has a third choice, "Orca sign-in, my relay" (a Relay
  server and a Token service address). `fleet/live.sh` starts in this mode:
  `ORCA_CLOUD_API_URL=https://login.onorca.dev`, `ORCA_CLOUD_CLIENT_ID=orca-desktop`,
  `ORCA_CLOUD_RELAY_TOKEN_URL=https://fleet-orca.tailfdcb79.ts.net:8443/v1/desktop/auth/relay-token`,
  `ORCA_RELAY_URL=https://relay.fork.works`, `ORCA_ARTIFACTS_API_URL=https://share.fork.works`.
- To do on Coolify: set `ALLOWED_EMAILS` on `forca-relay-auth` to the Orca account email, then
  redeploy it.
- The connector rebuild (FOR-472) is dropped. Our own push gateway (FOR-471) is not needed now.

| Service                           | Who runs it | Address                               |
| --------------------------------- | ----------- | ------------------------------------- |
| Relay (phone to Mac)              | Us          | `relay.fork.works`                    |
| Relay tokens                      | Us          | `forca-relay-auth`, Tailscale `:8443` |
| Artifacts (`orca artifacts`)      | Us          | `share.fork.works`                    |
| Sign-in                           | Orca        | `login.onorca.dev`                    |
| Phone push                        | Orca        | `push.onorca.dev`                     |
| Connector (Slack, Linear, GitHub) | Orca        | `connector.orca.dev`                  |
| Bots, feedback, console           | Orca        | `*.onorca.dev`                        |

The sections below are the plan from before this change.

## What Forca calls today

| Service                           | Orca address         | Ours                                  | State                                                       |
| --------------------------------- | -------------------- | ------------------------------------- | ----------------------------------------------------------- |
| Relay (phone to Mac)              | `relay.onorca.dev`   | `forca-relay`, `relay.fork.works`     | Live (`self-hosted-relay.md`)                               |
| Sign-in, relay tokens             | `login.onorca.dev`   | `forca-relay-auth`, Tailscale `:8443` | Live (`self-hosted-relay.md`)                               |
| Artifacts (`orca artifacts`)      | `share.onorca.dev`   | `forca-artifacts`, `share.fork.works` | FOR-470, building. Orca's server answers 401 to our sign-in |
| Phone push                        | `push.onorca.dev`    | `cloud/apps/push` (open source)       | FOR-471, waits on our own phone app                         |
| Connector (Slack, Linear, GitHub) | `connector.orca.dev` | to write, from `connector-contract`   | FOR-472, multi-week                                         |
| Feedback, console, bot share      | `*.onorca.dev`       | none                                  | Not planned                                                 |

## Artifacts (FOR-470)

- Code: `fleet/artifacts-server/` (same stack as `fleet/relay-auth`). It stores files on a volume at
  `/data`, checks the Bearer token by asking `forca-relay-auth` inside Coolify's network, and serves
  public pages at `https://share.fork.works`. HTML pages get a `sandbox` Content-Security-Policy.
- App seam: `artifact-cloud-config.ts` accepted only `onorca.dev`, `orca.dev` and loopback; a fleet
  seam now accepts our host. `fleet/live.sh` sets `ORCA_ARTIFACTS_API_URL`.
- Deploy: Coolify app `forca-artifacts`, base `/fleet/artifacts-server`, its `Dockerfile`, port
  8080, domain `share.fork.works` (the `*.fork.works` tunnel already covers it), volume at `/data`,
  auto-deploy on push watching `fleet/artifacts-server/**`.

## Push gateway (FOR-471)

- The server runs fine on Coolify: build context `cloud/`, `apps/push/Dockerfile`, port 8080,
  SQLite on a volume, `/health`. Needs `ORCA_PUSH_PUBLIC_URL`, `ORCA_PUSH_FCM_PROJECT_ID`, the three
  APNs values, `ORCA_PUSH_APNS_TOPIC`, `ORCA_PUSH_TRUSTED_PROXY_HOPS=1`, and a Firebase service
  account file through `GOOGLE_APPLICATION_CREDENTIALS`.
- **Blocker:** the App Store phone app's push tokens belong to Orca's Apple team
  (`com.stably.orca.mobile`) and Orca's Firebase project. Only Orca's keys can send to them. Our
  gateway helps only with our own phone app build.
- Our own phone app needs: an Apple developer account, a new bundle id and `.p8` push key, a new
  Firebase project (replaces `mobile/google-services.json`), the bundle id changed in
  `mobile/app.json`, `mobile/fastlane/Appfile` and `Fastfile` (`BUNDLE_ID`), then a Fastlane build.
  The phone has no relay or push address built in; it learns everything from the Mac.
- Desktop: no code change. `ORCA_PUSH_GATEWAY_URL` accepts any https origin. An app opened from
  Finder needs the address as a default in code or a saved setting, not only an env var.
- Until then push stays on Orca's gateway, which still works (it signs in with the Mac's key).

## Connector (FOR-472) — dropped 2026-12-20

We use Orca's connector with Orca's sign-in instead (see the change above). The notes stay for
reference.

- The desktop first asks the sign-in server for a connector token
  (`POST /v1/desktop/auth/connector-token`, reply `{connectorToken, expiresAt}`); relay-auth does
  not serve it yet. Then everything is under `/v1/connector/*` (`connector-endpoints.ts`).
- A hello reply that lists no `features` gets the basic behaviour, so the service can grow in
  steps. The `connector-wake` Worker is optional: without a wake offer the desktop long-polls.
- Seeds: `src/main/connector-cloud/fake-connector-cloud.test-fixture.ts` (core loop),
  `cloud/packages/connector-contract/src/test-fixtures/*.json`, and the contract's zod schemas.
- The address comes only from `ORCA_CONNECTOR_URL`; it needs a default or a Settings field like
  the relay server for a Finder-launched app.

Build order:

1. Connector token route in relay-auth (JWT signed with its key, checked through its JWKS). ~1 day.
2. Connector skeleton on Coolify: hello, bot-pages, poll, acks, events, replies, long-poll. ~1 week.
3. Webhooks: routes, public `/hooks/<id>`, trigger deliveries. ~3-4 days.
4. GitHub App: connect trip, state, webhooks to deliveries, replies. ~1-2 weeks.
5. Linear OAuth app and webhooks. ~1 week.
6. Slack per-bot apps (from the user's App Configuration token), events, interactivity, avatars,
   and the wake socket if polling is too slow. ~2-3 weeks.

Outside apps needed: one GitHub App (app id, private key, webhook secret, client id and secret),
one Linear OAuth app (client id and secret, webhook secret), and for Slack one app per bot made
from the user's config token, plus one "Sign in with Slack" app.
