# project-threads — worklog

## 2026-09-23 — enrolled (adaptive)

- What: enrolled as adaptive work item on founder request "implement Project Threads, fully working".
- Why: queue item 4; item 3 (policy and consent) is not built, so Threads carries its own minimal consent/grant records.
- Next: implement the base Thread slice.

## 2026-09-23 — base slice implemented (3c7892b5e9)

- What: protocol requests, ThreadService (tier recompute, consent, audit, restart-safe sends, Tier-2 memory Change Sets), ProviderRegistry (local Ollama default; `:cloud` = egress), side-panel Thread card.
- Why: founder request; charter acceptance criteria for Tiers 0–2, truthful selection, Project scoping, restart safety.
- Evidence: check + 131/131 tests + native selftest green; mutation check proved the remembered-chip test fails when the state looks like Tier 0; real gemma4 answer cited [S1] and ignored an injected instruction. Independent review found a grant-check bypass on commit replay — fixed with a regression test before commit.
- Failed approach: `cp` is aliased to `cp -i` here and hung a scripted restore; use `\cp -f`.
- Next: founder manual Chrome check; then MCP connectors.

## 2026-09-24 — open items done

- What: write lock (d10181d48a), MCP connectors (4964b14f97), Extension HUD (0634c4e49f), stage-2 page chats + HUD anti-clickjacking (781cee77c2), real Chromium E2E (a5b80c06bb).
- Why: founder "do the still open".
- Evidence: 163/163 tests incl. real extension + native host E2E; mutation check proved the race test fails without the lock; real gemma4 tool-call run. Review 2 found a page-controlled host could make the HUD invisible for clickjacking, and page removal leaked listeners — both fixed + tested.
- Failed approach: Playwright's waitForFunction adds page listeners, so listener-count assertions must poll with evaluate. Another session's `bun install` briefly removed hoisted playwright; waited it out.
- Next: founder manual Chrome check; L4.
