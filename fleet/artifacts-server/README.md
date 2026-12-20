# forca-artifacts-server

Forca's own Artifacts share server. It replaces Orca's closed `share.onorca.dev`, which does not
accept a Forca sign-in. `orca artifacts share|update|unshare|list|delete` and the app's Share
button talk to it, and anyone with a link reads the page at `https://share.fork.works/a/<slug>`.

Sign-in comes from our own sign-in service, `fleet/relay-auth`. This server asks it who a token
belongs to (`POST /v1/desktop/auth/capabilities`, the same call the Mac makes) and keeps the answer
for 60 seconds, keyed by a hash of the token. The owner of an artifact is the `cloudProfileId` in
that answer, so each Forca profile sees only its own artifacts.

## Endpoints

The API is the one the Mac calls (`src/main/artifacts/artifact-cloud-request.ts`). Every API call
needs `Authorization: Bearer <Forca sign-in token>`. Errors are JSON `{"code": "..."}`.

| Method   | Path                   | What it does                                                                                                                                             |
| -------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET      | `/health`              | `{"ok":true}`                                                                                                                                            |
| POST     | `/v1/artifacts`        | Share. Body `{content, contentType: text/html or text/markdown, fileName, title?}`. 201 `{artifact, shareUrl, editToken}`.                               |
| GET      | `/v1/artifacts`        | The caller's artifacts, newest first: `{artifacts: [{artifact, shareUrl}], nextCursor?}`. `?cursor=` for the next page, `?limit=` (default 50, max 100). |
| GET      | `/v1/artifacts/<slug>` | One artifact: `{artifact, shareUrl}`.                                                                                                                    |
| PUT      | `/v1/artifacts/<slug>` | Update. Needs `x-orca-edit-token`. Same body as share. `{artifact, shareUrl}`; the expiry moves forward.                                                 |
| DELETE   | `/v1/artifacts/<slug>` | Delete. 204. `x-orca-edit-token` is optional (the list's delete has none), but must match when sent.                                                     |
| GET/HEAD | `/a/<slug>`            | The public page. Anyone can read it. Unknown or expired: a 404 page.                                                                                     |
| GET      | `/robots.txt`          | Asks search engines to stay away.                                                                                                                        |

Details the Mac relies on:

- **Idempotency.** A share with an `idempotency-key` header that repeats within 24 hours gets the
  first answer again (same slug, same edit token, 200). The same key with a different body gets 422
  `idempotency_key_reused`.
- **Errors.** 401 `invalid_access_token` (missing or bad token; the Mac then refreshes its
  sign-in), 404 `artifact_not_found` (also for someone else's artifact), 403 `edit_token_required`
  or `invalid_edit_token`, 413 `artifact_too_large` (over 10 MiB of content), 400 `invalid_*`, 503
  `auth_unavailable` (relay-auth did not answer).
- **Rate limits.** Per profile, in memory, one-hour windows: `WRITES_PER_HOUR` shares, updates and
  deletes, and `READS_PER_HOUR` list calls. Over the limit: 429 with a `Retry-After` header and
  `{code: "artifact_rate_limited", message, retryAfterSeconds, resetAt, scope: "account", limit, windowSeconds}`,
  the shape `src/main/artifacts/artifact-cloud-rate-limit.ts` reads.
- **Expiry.** A link lives `RETENTION_DAYS` after its last share or update. After that the page is
  a 404, but the artifact stays in the list (the app's "Expired" filter) for `PURGE_AFTER_DAYS`,
  then an hourly sweep deletes its files.

## Public pages are safe to open

- **HTML** is served exactly as shared, with
  `Content-Security-Policy: sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms allow-modals allow-downloads`.
  There is no `allow-same-origin`, so the page runs in an opaque origin: it cannot read cookies or
  storage of this host, and cannot call the API with anyone's rights. The API uses only Bearer
  tokens, never cookies, and this server sets no cookies at all.
- **Markdown** is rendered here with `markdown-it` (`html: false`, so raw HTML is shown as text;
  `javascript:` links are dropped) into a plain page whose CSP allows no scripts.
- Every page sends `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer` and
  `X-Robots-Tag: noindex`. The app's preview adds `?embed=1`; it is ignored.

## Storage

`DATA_DIR/artifacts/<slug>.json` (metadata, the edit token's hash, and for 24 hours the create
answer for idempotent retries) and `DATA_DIR/artifacts/<slug>.content` (the file as shared).
Writes go to a temp file and are renamed. All metadata is loaded into memory at start. No database.

## Settings

| Variable           | Default                        | Meaning                                                                              |
| ------------------ | ------------------------------ | ------------------------------------------------------------------------------------ |
| `PORT`             | `8080`                         |                                                                                      |
| `DATA_DIR`         | `/data`                        | Where artifacts are kept. Must survive restarts. The service checks it can write.    |
| `AUTH_URL`         | `http://forca-relay-auth:8080` | relay-auth as this service reaches it (plain http is fine inside Coolify's network). |
| `PUBLIC_URL`       | `https://share.fork.works`     | The https origin links are built on (`<PUBLIC_URL>/a/<slug>`). No trailing slash.    |
| `RETENTION_DAYS`   | `90`                           | How long a link lives after its last share or update.                                |
| `PURGE_AFTER_DAYS` | `30`                           | How long an expired artifact stays listed before its files are deleted.              |
| `WRITES_PER_HOUR`  | `300`                          | Shares, updates and deletes per profile per hour.                                    |
| `READS_PER_HOUR`   | `3000`                         | List calls per profile per hour.                                                     |

## Deploy on Coolify

- New application in project `Forca Relay`, source `afurculita/forca` branch `fleet`.
- Build pack: Dockerfile. Base directory `/fleet/artifacts-server`, Dockerfile `Dockerfile`.
- Port `8080`. Health check `/health`.
- Persistent volume at `/data` (the image creates `/data` owned by `node`).
- Env: `AUTH_URL=http://forca-relay-auth:8080` (the network alias relay-auth already has on the
  `coolify` Docker network), `PUBLIC_URL=https://share.fork.works`.
- Domain: `https://share.fork.works`. The wildcard `*.fork.works` already goes through the
  Cloudflare Tunnel to Coolify's proxy, so DNS needs no change.
- Mac: `fleet/live.sh` sets `ORCA_ARTIFACTS_API_URL=https://share.fork.works`. Forca accepts any
  `fork.works` host there (`src/main/fleet/artifacts/artifact-api-host.ts`).
- Check: `curl https://share.fork.works/health`, then `orca artifacts list` and
  `orca artifacts share <file.md>` from Forca.

## Develop

```sh
npm install
npm test          # vitest; needs the repo root's node_modules (the tests import Forca's own code)
npm run typecheck
npm run build && DATA_DIR=./data AUTH_URL=http://127.0.0.1:8081 PUBLIC_URL=http://127.0.0.1:8080 npm start
```

The tests start this service and a real relay-auth, sign in with Forca's own sign-in code, and
drive the API with Forca's own `ArtifactCloudService` and `artifactRequest`
(`src/main/artifacts/`), so a change on either side that breaks the contract fails here.

Docker: `docker build -t forca-artifacts-server .` (port 8080, keep a volume at `/data`).
