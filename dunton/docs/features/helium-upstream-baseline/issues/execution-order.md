# Execution order

## Wave 1 — complete

- closed/01-prove-unchanged-helium-upstream-baseline

## Wave 2 — complete

- closed/03-refresh-helium-0.16.2-baseline

Issue 03 supersedes the active U0 selection without rewriting the completed
0.15.7 record. It must finish before U1 or Dunton derivative work resumes.

## Wave 3 — sequential, after wave 2 (superseded order: see wave 4)

- 02-prove-unchanged-helium-quality-matrix

Issue 02 consumes the immutable U0 artifact and evidence. It adds only the U1
quality matrix and compact evidence; it does not rebuild or patch Helium.

## Wave 4 — before U1, added 2026-09-24

- 04-refresh-helium-0.18.1-security-rehearsal

Upstream moved to `0.18.1`. Issue 04 refreshes U0 and doubles as the measured
security-update rehearsal. Issue 02 (U1) runs only after 04, against the new
artifact.
