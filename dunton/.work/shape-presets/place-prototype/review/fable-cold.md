# fable-cold — a first-time person walks the harbour

## Verdict

Works: warm picture, few steps, step 2 (layouts named by the browser I know) is instantly clear.
Holds it back: five nouns arrive unexplained (space, Profile, Library, model, provider); the picture's meaning lives only in a caption that reads like a credit.
Worst moment: "Let the tabs go" while every boat sails away, seconds after I imported 9 tabs. I think I lost them.

## Walk-through (before reading code)

**07:30 Welcome.** "Tabs drift. Work stays." I half get it. I click Begin. "Skip, use the defaults": which defaults? Boats, lighthouse: pretty, meaning unknown. I did not see the caption until screen 3; it looks like a credit line.

**10:40 Window.** Clear; "Familiar from Chrome" picks for me. I did not know the window on the water would change. Fine print brings first "space" and first "Profile", in 12px grey. I know neither word.

**13:30 Bring over.** Clear title. "Arc · Spaces become spaces" reads like a typo. "Library, in no space": what is Library? "no space" sounds like lost. "your first space": I have none. "Start fresh": skip, or erase? Importing: I watch the bars, not the boats. Then "9 paper boats came in. Those are your tabs." — the first time the picture is explained. I like it. Too late.

**18:10 Answers.** Hardest screen. "Personal Profile": a name I'm meant to know. "who does that work": who? "A model": of what? "a provider", "a key": to what? "Ask and Summarise": never seen them. "Banking spaces": I made none. I must pick and don't know enough to. Camera zooms to the lighthouse: why? "Wound by hand": means nothing. After picking, the beam rests on the town. Nice, unexplained.

**20:40 Dusk.** "Let the tabs go." All boats leave. The summary says "9 tabs"; the picture says they left. "Change something" goes back only to Answers.

Phone: caption hidden, so the metaphor is never explained at all.

## Proposals

1. **Keep my boats.** Imported boats stay moored at dusk; only the harbour's own drift off. Summary: "9 tabs, open in your first space". Why: kills the "I lost my tabs" fright; the headline then means *other* tabs. How: `stage()` step 4, skip `leave` when `b.imported`; `brought` string in `sheet()`. S.
2. **Rewrite Answers in plain words.** Why: five unknown nouns on one forced choice. How: `ANSWERS` notes and the step-3 `ob-fine` (see Words); drop the banking line. S.
3. **Say the picture once, in the welcome card.** "The boats are your tabs. The houses are what you keep. The lighthouse answers questions about it." Why: caption missed on desktop, absent on phone. How: one `ob-fine` in `sheet()` step 0. S.
4. **Introduce "space" where it is first used.** Welcome lead: "What you keep lives in spaces, one per thing you work on." How: `ob-lead`, step 0. S.
5. **Say what Skip does.** "Skip — Tab strip, bring nothing, Answers on this Mac." How: step-0 label built from `O.layout`. S.
6. **Tie the lighthouse to the choice.** Caption before picking: "The lighthouse is Answers. Pick, and watch its light." After: "The light reads the town, what you keep, and never leaves the harbour." How: `caption()` step-3 branches. S.
7. **Summary rows are the way back.** Each row jumps to its step; "Change something" → "Change a choice". How: `ob-sum` rows get `data-ob="goto" data-v`; `onClick` calls `go(v)`. M.
8. **Layout preview on hover/focus**; say "The window on the water shows your pick." How: `placeGhost(id)`, `mouseenter`/`focus` on `.ob-lay`. M.
9. **"182 of 412"** while importing. How: `count` in `sheet()` step 2. S.
10. **"Start fresh" → "Bring nothing".** S.

## Words

| Current | Better |
| --- | --- |
| Every space starts with this layout. A space or a Profile can choose its own later. | Your starting layout. Any space can pick its own later. |
| Arc · Spaces become spaces | Arc · Your Arc Spaces come along as spaces |
| 412 · they go to Library, in no space, until you add them to one | 412 · kept in your Library. Add any to a space when you need it. |
| Answers, for your Personal Profile. | Can Dunton answer questions about what you keep? |
| You choose who does that work. | You choose where that thinking happens. |
| A model that runs here. Nothing you keep leaves this Mac. | A small program on this Mac does the thinking. Nothing you keep leaves it. |
| On this Mac, and a provider I add / You add a key from a provider you trust, … | On this Mac, plus a service for hard questions / Later, you paste a key from a service you trust. It sees only what you ask. |
| Off / No model at all. … Ask and Summarise stay hidden. | No / Everything else works the same. The Ask and Summarise buttons stay hidden. |
| Only for the Personal Profile; another Profile asks for itself. Banking spaces never use answers. | For your Personal Profile, the one you are in now. A new Profile asks again. |

## Do not do

- Preselect an Answers option: a privacy choice; an explicit pick is right.
- Add a "what is a space" step: "three choices" is a promise.
- Hover tooltips on nouns: nobody hovers on a first run; put the meaning in the sentence.
- Rename Answers or the lighthouse: fixed; explain, don't rename.
- Change "Let the tabs go": fine once moored boats and "open in your first space" carry it.
