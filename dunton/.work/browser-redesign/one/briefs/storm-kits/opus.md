# Opus: kits, Knowledge and Projects in a plain space

## 0. What the docs already say

The written decisions do not conflict. Only the prototype contract is behind.

- ADR-0034 item 14 (`docs/decisions/ADR-0034-browser-shape.md:134-136`): "A space is a plain browser until it remembers. 'Make this a Project…' … or turning on Knowledge in 'Set up this space…', makes it a Project."
- Charter `docs/features/browser-shape/README.md:77`, Knowledge row: "Turning it on makes the space a Project; turning it off deletes nothing."
- Sitemap 08 line 31: "Knowledge, and Instructions inside it, belong to the Project." Glossary 126-127: "a space becomes a Project when it remembers."
- ADR-0034 item 14 (`:137-138`): "One space has at most one Project; one Project may span many spaces and Profiles."
- The gap: `core/API.md` § 5c (line 349) lists "Make this a Project…" as the only way to start one. It does not list the kit route.

So option A is already the decision. The founder is choosing between keeping it and reversing it (B). The real open questions sit inside A (section 4).

Three things I found that someone should clean up:
1. **Glossary 104-105** (Browser Context): "Its Profile and Project association are immutable for its lifetime." That contradicts making a Project "in place" (§ 5c, item 14). It is a stale line from the ADR-0012 era. Fix it.
2. **Files.** LOG 11-04 and the brief say Research keeps "Knowledge + Files". The charter kit table (lines 76-82) has no Files row. Glossary 653 puts "attached files" inside Knowledge. Decide: is Files a part of Knowledge, or its own thing?
3. **LOG line 106** says the space panel holds "Knowledge … Files, and the four parts". ADR-0034 item 15 and ADR-0035 item 5 say Skills, Connections and Runs are *not* setup items. The LOG line is the odd one out.

## 1. The options, walked

**Maria** wants to keep notes and pages for a trip to Lisbon. **Dan** is starting work on a product.

### A. The kit makes the space a Project (the current decision)
- **Maria** opens "Set up this space…" and picks Research. The tile says "Keeps what you save. Makes this space a Project." One line appears: a name, filled in from her tabs ("Lisbon trip"), and Done. The receipt has Undo. Her space now shows its name, and Knowledge appears in the panel.
- **Dan** picks Build and gets the same step. If he already has Projects, a second line offers "or add this space to: Acme app ▾".
- **Model and docs:** no change. Add the kit route to API § 5c and make `spaces.makeProject()` callable from the kit pick.
- **Risks:**
  - The word "Project" may feel heavy for a trip. A small risk of two names for one thing, if the tile says "remembers" and the receipt says "Project".
  - It is not a mode by the back door. The Project is a place, made by one visible action with Undo.
  - Off-means-gone: changing to the Browse kit hides Knowledge but must not end the Project. Sitemap 08 line 32 already says changing kit "deletes nothing".
  - Banking keeps nothing, so it never makes a Project.
  - AI off: Knowledge "works with Answers off" (ADR-0035 line 48). Fine. But the canvas tile says "Remembers, answers from it, sums it up". That is false when Answers is off, so make the tile say only what is true for that Profile.

### B. Any space can keep Knowledge; a Project becomes something else
- **Maria** picks Research. Knowledge appears with no Project and no name. This is the lightest path for her.
- **Dan** picks Build and gets Knowledge too. To get Skills, Connections or Runs he must also "Make this a Project…". He now has to learn two steps and a line between them.
- **Model and docs:** this rewrites ADR-0034 item 14, ADR-0035 item 1 ("Knowledge — what the Project knows"), sitemap 08 line 31, sitemap 16 (all of it is "Project Knowledge"), Glossary 126 and 705, and the § 5c rule that a plain space has no Knowledge side entry or ⌘K rows.
- **Risks:**
  - Two homes for knowledge. There would be space Knowledge and Project Knowledge, plus Areas (Glossary 5, "the home for a person's reusable knowledge"), plus the Library (Profile-wide kept things).
  - "Project = group of spaces" adds nothing, because a Project already spans many spaces (item 14).
  - "Project = the AI part" really is a mode by the back door. Projects would come to mean "AI on", which ADR-0034 rejected on 11-04 (the presets).
  - Moving a space between Projects would raise a new question about whose Knowledge wins.

### C. In a plain space, the kit list shows only Browse and Banking
- **Maria** does not see Research. She has to find "Make this a Project…" first, then the kits.
- This keeps § 5c to the letter. But it breaks the charter row 77 route, and it hides the most useful kit behind a word she did not look for. It fails her.

### D. "Research" is just the name for making a Project
- This is the same as A with different words. It works for Research. It does not work for Build, or for the person's own kits that keep Knowledge. The real rule is "anything that keeps makes a Project", not one magic kit name. I would drop it.

### E (mine). Lazy: the kit arms Keep, and the Project appears at the first save
- **Maria** picks Research. Nothing changes until she saves a page. Then the receipt says "Kept. This space is now 'Lisbon trip'. Rename · Undo." This is the most literal reading of "becomes a Project when it remembers".
- **Risk:** a hidden state ("armed, but not a Project yet") is a small mode. The panel would show "Knowledge: 0" with no Project. Dan gets no Project page to start from, and his template headings have nowhere to live. I would reject it, but keep the receipt wording for A.

## 2. UX and design impact

| Surface | A | B |
| --- | --- | --- |
| Space panel | Plain space: kit, Security, + Add. Knowledge appears once the space is a Project. | Knowledge appears in any space, so the panel grows in plain spaces. |
| "Set up this space…" | Research and Build tiles carry one line, "Makes this space a Project". An inline name field, plus "or add to <Project>". | No change to the tiles. A new door is still needed for Skills, Connections and Runs. |
| Project page | Unchanged. A kit-made Project opens with the kit's template headings. | It must explain why some Knowledge lives outside it. |
| Library | Stays the Profile-wide "things you kept". In a plain space, Keep goes to the Library. That is the trip person's light path. | The Library, space Knowledge and Project Knowledge blur together. Three names for "kept". |
| Onboarding | No change. Order stays layout → bring over → Answers (LOG). No Project at first run. | No change at first run. Every later explanation gets harder. |
| ⌘K | "research" and "remember" route to the kit or "Make this a Project…" (sitemap 08 line 26). | Knowledge rows appear in plain spaces, which breaks § 5c. |

## 3. Founder decisions each option keeps or breaks

| Decision | A | B | C | E |
| --- | --- | --- | --- | --- |
| API § 5c line 345, "A space with no Project … is a plain browser" | keeps | breaks | keeps | bends |
| API § 5c line 349, "Starting a Project is one quiet action" | bends: now two doors, which item 14 already says | keeps | keeps | bends |
| ADR-0034 item 14 (`:134-136`), turning on Knowledge makes a Project | keeps | breaks | breaks (route hidden) | keeps |
| ADR-0035 line 48, "Knowledge — what the Project knows" | keeps | breaks | keeps | keeps |
| Sitemap 08 line 31, Knowledge "belong[s] to the Project" | keeps | breaks | keeps | keeps |
| Charter line 77, Knowledge row | keeps | breaks | breaks | keeps |
| LOG line 71, "Kits set only what a space keeps and its security" | keeps | keeps | keeps | keeps |
| ADR-0034 item 16, a kit never carries a Connection or turns Agent Runs on | keeps | keeps | keeps | keeps |
| 11-04 rejection of the presets (ADR-0034, "Rejected: the 2026-11-03 draft") | keeps | at risk: "Project = AI part" | keeps | keeps |

## 4. Open questions inside A

Answer these, then update API § 5c.
1. **A new Project, or join one?** A Project spans many spaces. Picking Research in a second space should offer "add to <Project>". Make "new" the default only when the Profile has no Projects.
2. **Changing the kit never unmakes a Project.** Picking Browse in a Project space hides Knowledge and keeps the Project. Leaving a Project is its own explicit action.
3. **Banking inside a Project.** It opens a *new* space in its own Profile, since a space's Profile cannot change. It may join the Project. Item 14 allows a Project across Profiles, and "AI in this space: Off here" overrides the Project (Glossary 174-176).

## 5. Recommendation

Keep A. It is already the written decision, and it keeps one meaning for every word: Knowledge always belongs to a Project, and a Project is the place that remembers. Make the kit pick show the "Make this a Project…" step inline: name, "or add to <Project>", Undo. Then the second door is visible, not hidden. Fix API § 5c, Glossary 104-105, and the Files question. Reject B: it creates a second home for knowledge, and it pushes "Project" toward meaning "AI on", a mode the founder rejected twice.

**Least sure:** whether people like Maria accept the word "Project" for a trip. If testing shows they hesitate, the fix is softer receipt wording ("This space now remembers: Lisbon trip"). Do not move Knowledge out of Projects.
