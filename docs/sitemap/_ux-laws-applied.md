# Dunton — UX Laws Applied

Index of cognitive UX laws (per the `cognitive-ux-principles` skill)
governing Dunton's surfaces. Page IDs reference the `NN-*` files.

| Law | Plain English | Where it shows up |
| --- | --- | --- |
| Jakob's Law | Behave like things users already know | 10 (macOS panel physics), 11 (popovers), 33 (search-not-chat), 35 (clipper), 41 (system status), 50 (system log), 51 (System Settings register), 65 (quick-look preview) |
| Hick's Law | Fewer choices, faster decisions | 10 (one primary verb), 21 (two-action held state), 40 (≤2 recovery actions), 61, 64 (3 confidence levels), 66 (≤3 chip actions), 67 (3 modes), C1/C6 |
| Miller's Law | Chunk to ~5±2 | 10 (≤5 chrome elements), 20 (summary compression), 31 (3 sections), 50 (4-atom rows), 51 (3 sections), 60 (3 delta groups), 65 (5 counted sections), C8 |
| Fitts's Law | Big, near targets are faster | 10 (primary verb dominance), 20 (remove targets), 21, 34 (provenance targets), 35 (one-keystroke capture), C4, C5 |
| Doherty Threshold | Respond <400ms or show honest progress | 30 (job card), 33 (skeleton answers), 35 (3-second capture), C2 |
| Zeigarnik Effect | Open loops stay mentally active | 00 (setup checklist), 30 (durable jobs), 40 (pending drafts), 35 (inverted — instant closure), 62 (deliberate loop-closing), 66 (revisit chips) |
| Peak-End Rule | Ends and peaks define memory | 01 (S-06 first trust peak), 30 (honesty sets up the peak), 32 (S-26 receipt = product peak), 41 (protective end), 62, 70 (phone-leg confidence) |
| Von Restorff Effect | The different thing gets seen | 11 (suggestion chip), 20/21 (sensitive isolation, redactions), 31 (T3 accent reserve), 32 (diff + lines), 34 (conflict cells), 40 (warning register), 60 (contradictions — strongest in product), 61 (adversarial register), 63 (monoculture warning) |
| Gestalt: proximity / common region | Grouping = meaning | 31 (source vs generated registers), 20 (tray = consent region), 60 (delta anatomy) |
| Gestalt: common fate / similarity | Aligned things read together | 34 (matrix columns), 60 (group anatomy), 63 (badge system) |
| Serial-Position Effect | First and last positions carry weight | 10 (context first, action last), 31 (decision at end), 61 (anchor conclusion first), 62 (handoff written last, met first) |
| Tesler's Law | Complexity must live somewhere — put it in the system | 00 (security → copy-paste steps), 01 (schema cards), 32 (two-tier policy → two zones), 67 (mode matrix), 70 (one-way rules) |
| Postel's Law | Accept messy input, emit strict output | 11 (chip proposes, user disposes), 20 (messy tabs → bounded typed request) |
| Goal-Gradient Effect | Visible progress pulls completion | 00 (checklist), 01 (⟦●●○⟧ stepper) |
| Aesthetic-Usability Effect | Craft buys perceived (and real) trust | 21 (fact-table honesty), 41 (crafted worst moments), overall instrument register |
| Recognition over recall | Show, don't make users remember | 50 (audit answers), 51 (health at a glance), 64 (constraints capture), 65 (whole panel), 70 (include list) |
| Preattentive processing | Glyphs read before words | 63 (health badges) |
| Commitment devices | Externalized future intentions | 64 (revisit dates), 66 (chips honor them) |
| Law of Locality (Gestalt) | Errors render where the work is | 40 (in-flow), 41 (ambient), 51 (diagnostic home) |
| Confirmation-bias countering | Design against agreeable defaults | 60 (contradictions lead), 61 (countercase as first-class adversarial voice) |

Accessibility floor (WCAG 2.1 AA, keyboard-first, VoiceOver, reduced
motion, no color-only signaling) applies to every page — see
`_design-context.md`.
