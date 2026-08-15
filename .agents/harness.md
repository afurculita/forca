---
schema: harness/v2
feature_queue: docs/features/README.md
---

# Dunton Harness Overlay

## Dunton execution rules

Apply `apps/dunton/AGENTS.md` before every phase. Preserve the Dunton for
Chrome → local Runtime → portable Project authority boundary. Use
`docs/STATUS.md` to distinguish implemented behavior from specification-only
work, and keep historical wedge documents out of implementation scope unless a
feature charter explicitly re-derives them.

`/work:next dunton` reads [the feature index](../docs/features/README.md) as
the current delivery queue. The index owns membership and order; each charter
owns only its `depends_on` graph and `delivery_status`; `.work/STATE.md` owns
the mutable execution lifecycle. Do not resume `sweep-wedge` until its named
prerequisites are complete; its legacy PRD and issue tree are historical inputs,
not executable backlog.

For an extension UI change, verify the real unpacked extension manually and
write the result to the feature QA artifact. For Runtime, Native Messaging, or
installer work, run `npm run selftest:runtime`. For DPPS work, run
`npm run validate:dpps`. Shared protocol changes require `npm run sync:extension`
before checks.

## Gates

| gate | when | skill | exec | blocking | condition |
| --- | --- | --- | --- | --- | --- |
| static-checks | `after-L3.execute` | `npm run check && npm test` from `apps/dunton/`; also run the conditional validation named above | agent | yes | always |
