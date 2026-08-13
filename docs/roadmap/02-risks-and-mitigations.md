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
| Extension cannot express the desired UX | treat extension as useful Project layer; promote browser only for native capabilities |
| Browser feels like an Arc clone | differentiate through Project graph, local files, Runs, portability, and ongoing Steward responsibility |
