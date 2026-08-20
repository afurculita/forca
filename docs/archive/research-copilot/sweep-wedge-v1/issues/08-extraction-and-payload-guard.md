---
status: ready-for-agent
app: dunton
feature: sweep-wedge
created: 2026-08-07
assignee: ~
depends-on: [07]
---

# Readable-text extraction, sensitive-page classifier, payload transparency

## Context

Least-privilege capture ([PRD](../PRD.md) § Source tray, § Implementation
Decisions — Content extraction). Extraction is user-invoked at sweep time
(no background collection), readable text only. A sensitive-page classifier
(login/payment/local/admin/form-heavy heuristics) deselects sources by
default with an explicit per-source review to include. Each expanded tray
entry exposes exactly what leaves the browser: origin, canonical URL, excerpt
preview, bounded size estimate, redaction markers.

## User stories covered

- **US-09** — inspectable bounded payload per tray entry (e2e)
- **US-10** — sensitive pages excluded by default; explicit per-source review
  to include (e2e)
- **US-11** — readable text only; no cookies/history/credentials/form
  values/storage/auth headers/private iframes (qa-auto)

## Acceptance criteria

- [ ] Expanded tray entry shows origin, canonical URL, extracted-excerpt
      preview, payload size estimate; redacted entries carry a visible marker
- [ ] A tab matching a sensitive classification renders deselected with a
      "blocked by default" badge; inclusion requires the explicit per-source
      review action; otherwise the request dispatches without it
- [ ] Extension manifest requests no `cookies`/`history` permissions
      (asserted in an automated check)
- [ ] Automated run over a fixture page with filled form fields and iframes:
      captured payload contains readable article text only — no form values,
      cookie, or header material
- [ ] Classifier heuristics unit-tested as a pure module

## File scope

- `apps/dunton/extension/src/extraction/` — content-script extraction,
  canonical URL, size bounding, redaction
- `apps/dunton/extension/src/classifier/` — sensitive-page heuristics
- `apps/dunton/extension/src/tray/entry-detail*` — expanded-entry view
  (extends issue 07's tray)
- `apps/dunton/extension/e2e/payload.spec.ts` + fixture pages

## Test expectations

- e2e (US-09, US-10); qa-auto payload spec + manifest assertion (US-11);
  unit for the classifier

## Blocked by

- 07-source-tray

## Comments
