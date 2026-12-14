---
title: Dunton — Open Project Vaults — open questions
type: open-questions
app: dunton
feature: open-project-vaults
---

# Open questions — Open Project Vaults

| # | Question | Resolves in | Notes |
| --- | --- | --- | --- |
| Q1 | Which fields are human/file-owned versus Dunton-owned, field by field? | Charter design | The whole model rests on this table existing and being complete. |
| Q2 | What is the v1 preview byte cap, and which encodings are eligible? | Charter design | RFC-0001b sets UTF-8 text and bounded raster images; the numbers are open. |
| Q3 | How are conflicts presented when a field's authority changed between edits? | Charter design | Rare, but the failure is silent data loss. |
| Q4 | Does the Code Root write contract live here or in [code-environments](../code-environments/README.md)? | Joint design | ADR-0022 and ADR-0023 both touch it; exactly one must own it. |
| Q5 | What happens when a Root is moved rather than deleted? | Charter design | Relink must be offered without ever silently rebinding. |
| Q6 | Should the Vault expose a rebuildable implementation cache, and if so how is it prevented from becoming a source of truth? | Charter design | RFC-0001b permits a cache but denies it authority. |

## Notes

**Q1 is not documentation work.** Until the field-authority table exists, the
"one authority per field" build check cannot be written, and without that check
the rule is only an intention.

**Q4 must not be answered twice.** If both charters specify a Code Root write
contract, they will diverge. The cheaper resolution is to name one owner now.
