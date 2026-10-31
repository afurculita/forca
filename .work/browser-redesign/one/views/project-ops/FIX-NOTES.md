# Fix round notes · project ops (2026-10-30)

Picks: 13/a, 17d/d, 17e/a, 25/a, 26/a. Items below need more than a fix, so they were not built.

- 17d/d "Ask me before each run" (fable): no setting holds it (`ai.acts` is on/off only; `executor.mode: 'Ask'` is fixture text). It needs a new setting row first.
- 17d/d progress: the grant step now holds the picker and names the grant's tabs, but Start goes to Run r-415 (Async runtime, no tabs), so no live grant is shown while it works. One Run from grant to progress needs a fixture change.
- 25/a "sync" (peer): the sentence now reads "sync … both ways with <place>". The places list has no "another Dunton", which the old label named.
- 13/a "move the note back from General": already true. `restore` sits in Halden onboarding; first-use, default-space and ambiguous stay in General because the Project is not open yet there.
- 17d/a (runner-up) shares `head()` with the picks and was left unchanged, with no back link.
