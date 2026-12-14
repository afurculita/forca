# Persona revisit — Opus (blind)

Recommendation: E = keep RFC-0009 (sign-ins only), name it Sign-in, and send life-area names to Profiles: the creating screen checks the typed name against a fixed list (Work, Personal, Home, Family, Kids, School, Banking, Shopping) and offers "Make a Profile instead". The RFC's own table already says Work and Personal are Profiles.
- A: fills the gap no browser fills (Admin next to Customer A in one window); smallest build; safety rules hold. Firefox Containers' Personal/Work/Banking defaults taught the life-area model.
- B (+history): a second Profile in all but name; tidiness not privacy; hurts QA/support who want Admin and Customer A history together; breaks the RFC non-goal and Gate 4.
- C (+passwords): worse than B; passkeys are Profile-bound. Cheaper gain: remember which saved password was used in which sign-in and offer it first (a hint, not a wall).
- D (fast Profiles): one concept; loses side-by-side and Casts; the RFC's own fallback if falsifier 6 fires.
- E: picker "Open as ▸ Client A · Admin · New sign-in…" + "Open in another Profile…"; reopen keeps the sign-in tag. Falsifier: re-run the cold test with job labels; if readers still expect separate history, take D.
Name: Sign-in (Settings list "Sign-ins"); keep apart from the browser's own sync sign-in row.
Creating screen: "{Name} keeps its own site sign-ins; history, saved passwords and extensions stay shared with {Profile}." For life-area names: "Want Work fully separate, with its own passwords and history? Make it a Profile."
