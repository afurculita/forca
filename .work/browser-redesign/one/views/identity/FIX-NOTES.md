# Identity · fix round notes (2026-10-30)

- 41/d, "Studio" is both a Profile and a group: the fix is in fixture data. Filed as R-fix-identity-1. The view is unchanged.
- Shared helpers in `identity.d.js` (`truth`, `preflight`) and `identity.a.js` (`profileOption`, `noSpaceSheet`) now use § 4's words ("saved logins", "Studio · General"). 40/d and 41/a are runner-ups that use the same helpers, so they show these words too. Only wording changed; their layout is the same.
- 43/d, clear-data: the sign-out warning shows only while "Site data and saved logins" is ticked, and the receipt says "signed out" only if it was ticked.
