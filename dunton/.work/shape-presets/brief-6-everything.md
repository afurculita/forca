# Brief 6: One place to see everything you have

You are one of three independent reviewers (Opus, Fable, Astra). Work alone. In `.work/shape-presets/`,
read only this brief and `debate-synthesis.md`. Plain English, short sentences, one idea each. Name real
files with line numbers when you rely on them. Do not edit anything under `docs/` (another agent is).

## This is a brainstorm

The founder does not know the answer. Explore widely, give your own opinion and how sure you are, and
analyse UX and design impact (screen weight, finding things, first run). Progressive discovery is a
golden rule: tools wait, the screen rests.

## The founder's ask (2026-11-04)

> Claude has Artifacts, ChatGPT has Space. We also need a place where we see all the things we have.

- **Claude's Artifacts page:** All / Yours / Shared with you; "Make something new" (Docs, Slides,
  Design, Dashboard); a grid of cards with thumbnails and "Opened Nov 1"; search, filter, list/grid.
- **ChatGPT's Space:** a left list (All, Pages, Slides, Sites, Images, Google Drive, Recents, Spaces);
  tabs Suggested / Favorites / Your items / Shared with you; a table Name · Source · Last activity;
  a Create button; grid/list toggle.

## What Dunton already has (read these)

- `docs/GLOSSARY.md`: **Artifact** (line 7: a managed output made by a person or a Run), **Resource**
  (~743: anything a Project holds: page, file, repo, conversation, note, dataset, artifact), **Profile
  Library** (~602: bookmarks + Collections, per Profile, never model context without capture),
  **Collection** (~616), **Working Set** (~811), **Project Share** (~587), **Craft** (~268), **Attention
  Inbox** (~11), **Open Project Vault** (~441).
- Sitemap pages in `docs/sitemap/browser/`: 03 new-tab Project home, 10 Project switcher, 16 Project
  Knowledge, 60 Project-aware history, 61 downloads, 62 Profile Library and bookmarks, 26 Open Project
  Vault, 34 Glance archive.
- ADR-0012 (Profiles isolate; spaces organize), ADR-0025 (bookmarks and Library), `docs/DUNTON.md`.

## Decided context

Spaces are what people see; a space that remembers is a Project. A Project keeps Knowledge (with
Instructions on top), Skills, Connections and Runs. Kits set a space up. Profiles are a hard boundary:
cookies, passwords, history and extensions never cross. Interface words to avoid: AI, workspace, magic,
Steward, Persona (`.work/browser-redesign/kit/vocabulary.json`).

## Questions to explore

1. **What is "a thing you have"?** Bookmarks, kept pages, notes, decisions, files, Threads, Run results
   and Artifacts, Skills, downloads, Workshop apps, Glance archive, history? Which belong in the
   everything place and which stay out? One sentence that tells a person what lives there.
2. **Scope.** One Profile, or all Profiles at once (and how that respects isolation)? All spaces in a
   Profile, with the space as a column/filter like ChatGPT's "Source"?
3. **Merge or replace.** Does this become the Profile Library (bookmarks + everything), replace
   History/Downloads pages, or sit beside them? Fewer places vs a muddle.
4. **Name.** Library, Shelf, Everything, Your things, Collection, Archive, Stash… Check collisions with
   the glossary and the banned list.
5. **Shape.** Grid with thumbnails vs table vs a timeline; filters by kind, space, source, who made it
   (you vs a Run); "Make something new" or not (Dunton is a browser, not an editor). How does it differ
   from the Project page and from Knowledge search? How does a person reach it (space label, ⌘K,
   new tab, a sidebar icon)?
6. **Power.** What can it do that Claude/ChatGPT cannot because Dunton is the browser: everything you
   saw and kept across sites, local files, sign-ins? Move a thing between spaces, open it in a Glance,
   "where did this come from" (source page and date), send to a Run.
7. **Privacy.** What must never appear there (another Profile's items, Banking space items in a
   shared view, model proposals not yet adopted)?
8. **Three bold ideas each**, with the one-line risk of each.

## Output

Ranked recommendation with confidence, the "what lives here" sentence, the naming table with
collisions marked, a short plain-text screen sketch, the privacy rules, the 3 biggest risks.
Under 1,300 words.

## Your output file

Opus: `.work/shape-presets/everything-opus.md` · Fable: `.work/shape-presets/everything-fable.md` ·
Astra: `.work/shape-presets/everything-astra.md` (Astra: put your whole answer in your final message;
it is captured to that file).
