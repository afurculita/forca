---
title: Dunton — Runtime policy and consent — open questions
type: open-questions
app: dunton
feature: runtime-policy-and-consent
---

# Open questions — Runtime policy and consent

| # | Question | Resolves in | Notes |
| --- | --- | --- | --- |
| Q1 | What is the initial sensitivity taxonomy? | Before implementation (charter handoff) | Named by the charter as a precondition; still unspecified. |
| Q2 | Receipt retention window, and what happens at expiry | Before implementation | Receipts are the audit trail; expiry is a policy decision, not a storage one. |
| Q3 | Default expiration for a consent grant | Before implementation | Too short is friction; too long defeats "time-bounded". |
| Q4 | Does a remembered Tier-1 consent expire by time, by count, or both? | Joint with [project-threads](../project-threads/open-questions.md) | The composer must render its remaining validity truthfully either way. |
| Q5 | How is an egress budget expressed and enforced — tokens, requests, cost? | Before implementation | Affects what a pre-egress preview can honestly promise. |
| Q6 | What is the recovery path when a receipt exists but the corresponding durable write did not land? | Implementation | The crash boundary makes this rare; rare is not never. |
| Q7 | Which channel delivers safety policy data, and who signs it? | Before implementation | Options: the Runtime's own update channel, or the Chromium component updater in Dunton Browser. The extension-only surface has no component updater. |
| Q8 | What seeds the first safety policy data version? | Before implementation | Candidates: public payment and captcha provider lists, Safe Browsing categories, and hand-written credential-field detectors. Licensing of each source must be checked. |

## Notes

**Q1 blocks the other five.** Sensitivity classification is an input to capture
rules, egress review, retention, and redaction. Every other question here
assumes it exists.

**Q6 is the one that needs a real answer, not a rule.** Under ADR-0031's
prepare/start split a receipt is persisted atomically with its outcome, so the
gap should be impossible — but the recovery path must still be specified, since
"impossible" states are the ones nobody writes handling for.
