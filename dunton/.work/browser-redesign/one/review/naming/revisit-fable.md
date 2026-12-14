# Persona revisit — Fable (blind)

Recommendation: E = keep RFC-0009 (sign-ins only, A) and fix the framing, not the feature. The cold test failed because "Work"/"Personal" name people, and a separate person is what a Profile is for. RFC-0009's own examples are Admin · Customer A · Viewer.
- A sign-ins only: low build (storage-partition spike), low Heft; Firefox Containers do exactly this and say so; safety rules unchanged; RFC Gate 4 already names "Personas isolate history" as a failure.
- B + history: high build (history, suggestions, downloads, session restore are Profile-wide); becomes a mini-Profile; Heft up (selector on every history view); passwords still shared; breaks "subordinate session selector, never a boundary".
- C + passwords: second password store; highest Profile confusion; deletion/export/promote become credential migrations the RFC refuses.
- D drop it, fast Profiles: right for Work/Personal; loses side-by-side Admin vs Customer A in one window; RFC already routes Work/Personal to Promote to Profile.
- E: change the creating screen's sample names (Admin, Customer A, second Google account); label by the site account ("Open as alex@acme.com"); nudge when named Work/Personal/Home/a person: "For a separate person with their own passwords and history, make a Profile."
Name: Sign-in (list Sign-ins). Creating screen: "A sign-in keeps its own cookies and site logins, so you can be signed in to the same site twice. Passwords, history, bookmarks and extensions stay shared with this Profile; for a separate person, make a Profile."
Note: my cold test used Work/Personal examples — a framing flaw that pushed readers to the Profile model.
