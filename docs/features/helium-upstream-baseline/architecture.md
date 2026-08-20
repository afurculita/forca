---
title: Dunton — Helium upstream baseline — architecture
type: architecture
app: dunton
feature: helium-upstream-baseline
status: accepted
date: 2026-08-20
surface: browser
---

# Architecture — Helium upstream baseline

The baseline is an evidence-producing release-engineering track. It consumes
immutable upstream refs and emits provenance, build records, endpoint/asset
dispositions, baseline binaries, smoke results, and a rehearsed refresh path.
It emits no product contract and owns no Runtime or BrowserHost authority.

```text
immutable Helium refs → inventory → unchanged build → clean reproduction
                      → isolated patch tail → security-update rehearsal
```

Evidence must identify the host environment and exact inputs. Generated build
output and upstream clones do not belong in the application source tree.
