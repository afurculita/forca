# forca-relay-auth

The token service for Forca's self-hosted mobile relay (plan: `fleet/plans/self-hosted-relay.md`,
option A). It does two jobs:

1. **Owner sign-in for the Mac.** It answers the same desktop sign-in calls Forca makes to Orca
   Cloud (`src/main/orca-profiles/cloud-auth/`), for one owner account. The browser page approves
   with one click, or asks for `OWNER_PASSWORD` when it is set. Capabilities always include
   `relay.use: true`, so Relay shows as available.
2. **Relay tokens.** It signs the short ES256 tokens the relay checks
   (`cloud/apps/relay/src/authentication/relay-token-verifier.ts`) and serves their public key.
3. **Orca sign-in, our relay** (since 2026-12-20). When the Mac signs in with Orca, it sends its
   Orca access token here. `relay-token` and `capabilities` accept it: the service asks Orca's
   `POST /v1/desktop/auth/capabilities` who the token belongs to (answers kept 60 s, by token
   hash), and accepts it only if that account's email is on `ALLOWED_EMAILS`. Orca's flags are
   not passed on; the reply always says `relay.use: true`. The Artifacts server
   (`fleet/artifacts-server`) asks the same `capabilities` route, so Orca sign-ins work there too.
   Orca tokens get 401 `invalid_access_token` (Orca does not know it), 403 `email_not_allowed`,
   503 `orca_unavailable` (Orca cannot be reached) or 502 `orca_profile_missing` (Orca did not
   say who it is). Our own tokens (`fra_`, `frr_`) are never sent to Orca.

It is meant to be reachable only over Tailscale. It has no public domain.

## Endpoints

| Method   | Path                            | What it does                                                                    |
| -------- | ------------------------------- | ------------------------------------------------------------------------------- |
| GET      | `/health`                       | `{"ok":true}`                                                                   |
| GET      | `/.well-known/jwks.json`        | The public signing key                                                          |
| GET/POST | `/v1/desktop/auth/authorize`    | Browser page; PKCE S256; redirects to `http://127.0.0.1:<port>/auth/callback`   |
| POST     | `/v1/desktop/auth/session`      | Code + verifier → access token, refresh token, profile, capabilities            |
| POST     | `/v1/desktop/auth/refresh`      | Rotates the refresh token (a lost answer may be retried for 60 s)               |
| POST     | `/v1/desktop/auth/capabilities` | `flags: {"relay.use": true}` and `refreshedAt`; also takes Orca tokens          |
| POST     | `/v1/desktop/auth/relay-token`  | `{relayHostId, hostPublicKeyB64}` → exactly `{relayToken, expiresAt}`; Orca too |
| POST     | `/v1/desktop/auth/profile`      | Hands back the current session (one profile per sign-in)                        |
| POST     | `/v1/desktop/auth/org`          | 404 `org_not_found` (there are no organizations)                                |
| POST     | `/v1/desktop/auth/logout`       | Ends the session                                                                |

Relay tokens: `iss` = `ISSUER`, `aud` = `orca-relay`, `sub` = `OWNER_ID` (for an Orca token:
the Orca user id), `prof` = the cloud profile id (for an Orca token: the Orca profile id), `relayHostId` (checked against the first 16 characters of the base64url sha256 of the
Mac's public key), `purpose` = `host-control`, 5 minutes to live.

## Settings

| Variable                                | Needed | Meaning                                                                                                                                  |
| --------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `SIGNING_KEY`                           | yes    | ES256 (P-256) private key, PKCS#8 PEM (literal `\n` is fine) or JWK JSON. Make one with `npm run generate-key` (add `-- --jwk` for JWK). |
| `ISSUER`                                | yes    | This service's https origin, no trailing slash. The relay's `ORCA_RELAY_AUTH_ISSUER` must be the same.                                   |
| `DATA_DIR`                              | yes    | Folder for `relay-auth-sessions.json` (token hashes only). The Docker image sets `/data`.                                                |
| `PORT`                                  | no     | Default `8080`.                                                                                                                          |
| `CLIENT_ID`                             | no     | Default `forca-desktop`. The Mac's `ORCA_CLOUD_CLIENT_ID` must be the same.                                                              |
| `OWNER_PASSWORD`                        | no     | When set, the sign-in page asks for it (5 wrong tries lock it for 10 minutes).                                                           |
| `OWNER_ID`, `OWNER_EMAIL`, `OWNER_NAME` | no     | Shown in Forca; `OWNER_ID` is the token's `sub`. Defaults `forca-owner`, `owner@forca.local`, `Forca owner`.                             |
| `ORCA_AUTH_URL`                         | no     | Orca's sign-in server, asked about Orca tokens. Default `https://login.onorca.dev`. Set it empty to turn Orca tokens off.                |
| `ALLOWED_EMAILS`                        | no     | Comma-separated Orca account emails (any case) whose tokens are accepted. Empty (the default) refuses every Orca token.                  |

The service refuses to start if `SIGNING_KEY`, `ISSUER` or `DATA_DIR` is missing, if the key is
not P-256, or if it cannot write to `DATA_DIR`.

## Wiring

- Relay (`forca-relay`): `ORCA_RELAY_AUTH_ISSUER` = `ISSUER`; `ORCA_RELAY_JWKS_URL` = this
  service's key list as the relay reaches it inside Coolify's network, for example
  `http://<forca-relay-auth container>:8080/.well-known/jwks.json`.
- Mac with Orca sign-in (the default in `fleet/live.sh` since 2026-12-20):
  `ORCA_CLOUD_API_URL=https://login.onorca.dev`, `ORCA_CLOUD_CLIENT_ID=orca-desktop`,
  `ORCA_CLOUD_RELAY_TOKEN_URL` = this service's `/v1/desktop/auth/relay-token` (for example on the
  `tailscale serve` address), `ORCA_RELAY_URL=https://relay.fork.works`. In Settings this is
  "Orca sign-in, my relay".
- Mac with our own sign-in: `ORCA_CLOUD_API_URL` = this service's address,
  `ORCA_CLOUD_CLIENT_ID` = `CLIENT_ID`, `ORCA_RELAY_URL=https://relay.fork.works`.

## Develop

```sh
npm install
npm test          # vitest; needs the repo root's node_modules (the tests import Forca's own client code)
npm run typecheck
npm run build && SIGNING_KEY="$(npm run -s generate-key)" ISSUER=http://127.0.0.1:8080 DATA_DIR=./data npm start
```

The tests start the real service and drive it with Forca's own sign-in and relay-token code
(`src/main/...`) and the relay's own verifier (`cloud/apps/relay/...`), so a change on either side
that breaks the contract fails here.

Docker: `docker build -t forca-relay-auth .` (port 8080, keep a volume at `/data`).
