---
surface: extension
---

# Dunton for Chrome — extension sitemap

This sitemap covers **only the extension surface (Dunton for Chrome)** — the
HUD overlay (primary), MV3 side panel, New Tab Project Home, and
companion pairing flows. It does not
describe Dunton Browser; browser-surface planning starts from
[`../architecture/07-browser-first-platform.md`](../architecture/07-browser-first-platform.md).

Scope and status:

- The canonical extension scope is
  [`../product/08-dunton-for-chrome-mvp.md`](../product/08-dunton-for-chrome-mvp.md);
  where a page here exceeds that scope, the MVP doc wins.
- These pages were first drafted during the research-copilot wedge. Pages
  10, 11, 20, 21, 30, 31, 32, and the new 36 are now **re-derived against
  Project semantics** per the approved sweep-wedge v2 spec
  ([`../specs/2026-08-13-sweep-wedge-v2-design.md`](../specs/2026-08-13-sweep-wedge-v2-design.md)):
  one verb (Sweep), HUD invokes → side panel reviews → full-page
  escalation, capture-all-swept-pages as Resources, local-model-first,
  per-claim citations, explicit confirm-before-save, durable Runs. Pages
  33 and 34 are deferred (not in v2; tray-narrowing + comparative question
  covers compare) and 35 is superseded (Briefs no longer exist). The
  remaining wedge-era pages (00, 40–70) still reference Notion, Briefs, or
  wedge Sweep semantics and must be re-derived before implementation;
  `01-guided-hub-setup.md` (guided Notion hub setup) remains historical.
- `00-first-run-connection.md` is additionally superseded by
  [ADR-0011](../decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md)
  for installation and pairing.
