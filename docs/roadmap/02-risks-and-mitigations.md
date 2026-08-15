---
surface: platform
---

# Risks and mitigations

| Risk | Mitigation |
|---|---|
| Browser maintenance overwhelms product work | Extension-first validation; stable browser-platform boundary; minimal patches; automated rebase checks |
| Users do not understand Projects versus Profiles | Keep Profiles rare and identity-focused; make Projects the daily surface; progressive explanation |
| Agent suggestions become noise | Event-driven Steward; intervention budgets; quiet mode; attention thresholds |
| Local access feels invasive | Explicit roots; local-only default; inspectable indexes; separate egress capability |
| Provider adapter churn | Version pinning; structured protocols; adapter conformance tests; provider-independent state |
| Portability conflicts with performance | Canonical open records plus rebuildable materialized indexes |
| Projects become permanent clutter | lifecycle, Scratch mode, completion prompts, archival, and re-entry quality metrics |
| Automatic routing uses wrong identity | deterministic identity rules, visible profile indicator, no silent cross-profile switch |
| Agent corrupts work | worktree/copy isolation, revision checks, staged writes, partial merge, backups |
| Web prompt injection influences actions | origin-tainted data, deterministic broker, secrets outside context, explicit commits |
| Site markup or route changes break a Lens | first-party route allowlists, versioned extractors, sanitized fixtures, visual regression, original-return fallback, and safe disable without page data |
| A beautiful reader becomes ambient collection or egress | explicit active-document invocation, time-bounded `browser.read_visible`, ephemeral origin-tainted projection, separate capture/Run grants, and public read-only initial routes |
| Site adaptation conflicts with terms, attribution, captions, or sensitive surfaces | preserve native/source links, legal and product review per site, first-party public/read-only scope, and defer media/authenticated surfaces until their policy is proven |
| Extension cannot express the desired UX | treat extension as useful Project layer; promote browser only for native capabilities |
| Browser feels like an Arc clone | differentiate through Project graph, local files, Runs, portability, and ongoing Steward responsibility |
