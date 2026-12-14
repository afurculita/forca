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
dispositions, baseline binaries, clean-profile smoke results, an
independent-replay-ready evidence packet, and a rehearsed refresh path. One
successful unchanged official build and smoke plus the complete U0 evidence can
emit the bounded `baseline` `GO`; a Run 02 execution is optional extra
assurance. It emits no product contract and owns no Runtime or BrowserHost
authority.

```text
immutable Helium refs → inventory → unchanged build/smoke → replay-ready packet
                      → isolated patch tail → security-update rehearsal
```

U3's mechanical refresh evidence proves that upstream intake, patch
application, component checks, and build remain operable. Foundation Issue 13
separately requires a full rehearsal through a signed, tested, available Dunton
update, consuming U3 evidence where inputs match. U3 does not depend on Issue
13; only the downstream rehearsal can establish full release turnaround.

Evidence must identify the host environment and exact inputs. Generated build
output and upstream clones do not belong in the application source tree.
The selected pair is immutable inside one evaluation, but every new baseline
selection first resolves the newest stable matched upstream releases.

The U0 smoke may isolate host credential state with Helium's documented
`--use-mock-keychain` test switch. That path proves browser startup,
navigation, tab lifecycle, and shutdown only. Real Keychain integration and
default-launch behavior remain separate distribution/runtime tests.
