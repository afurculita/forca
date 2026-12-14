---
title: Dunton — Desktop companion — open questions
type: open-questions
app: dunton
feature: desktop-companion
---

# Open questions — Desktop companion

| # | Question | Resolves in | Notes |
| --- | --- | --- | --- |
| Q1 | Which Chromium browsers count as *recognized* at launch, and what evidence promotes one? | Charter design | ADR-0011 fixes the rule (`auto` = recognized installed targets) but not the list. Breadth is not the argument. |
| Q2 | Code-signing, notarization, and update channels per platform — one updater or three? | Pre-release engineering | Ties to ADR-0027's Chromium release-engineering obligation; the two should not be solved twice. |
| Q3 | How long may an ID-migration window retain an earlier exact extension ID? | Charter design | Must be bounded and published. An unbounded window is a permanently widened allow-list. |
| Q4 | Does managed deployment need a separate configuration surface, or is organization extension policy sufficient? | Charter design | ADR-0011 permits policy deployment; it does not specify configuration. |
| Q5 | What does Desktop show when a person has several Profiles in one recognized browser? | Charter design | The installer must not read profile contents, so it can register a browser target but cannot enumerate profiles. The honest answer may be that it does not mention profiles at all. |
| Q6 | Should Desktop surface Runtime health continuously, or only during install and repair? | Charter design | Continuous status risks becoming an ambient tray agent, which the boundary in `architecture.md` § 6 rules out. |

## Notes

**Q5 is the one with a trap.** It is tempting to help a person pick the right
Profile, but doing so requires exactly the profile-directory read ADR-0011
forbids. If the answer is "Desktop cannot know", the interface must say so
rather than infer.

**Q2 should not be answered in isolation.** Signing, notarization, and update
reliability are also
[ADR-0027](../../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md)
obligations for the browser. Solving them once for both is cheaper than twice.
