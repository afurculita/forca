# Forca Design: OpenDesign's features, built into Forca

Status: proposal, 2026-12-13. Nothing built yet.

## The rule

Forca does all the design work itself. There is no OpenDesign app, daemon, `od` CLI or API call.
OpenDesign (github.com/nexu-io/open-design, Apache-2.0) is only two things for us:

1. **A feature list** to match and beat.
2. **A content source.** We may copy its design systems, templates, craft rules and skills, keeping
   each item's license and credit (see "Content we copy").

Users should never need to open OpenDesign.

## Why Forca can beat OpenDesign

OpenDesign has to spawn an agent in a folder of its own, then hand the design off to "your coding
agent". Forca already _is_ the place where the coding agent, the repo, the browser and the phone
live. So:

- The design is a file in the worktree, on the branch, next to the code that will build it.
- The agent that designs it is the agent that builds it. There is no handoff step.
- Forca has a real browser (CDP). It can read a live site's real styles and check that the built
  page matches the design.
- Forca runs many agents in parallel, so it can make many rival designs at once.
- Review works from the phone through the existing mobile app.

## Feature map

| OpenDesign feature                                         | Native Forca version                                                                                                                                          | Reuse in Forca today                                                                                                                                    | New work                                                                                |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Brief → project (prototype, deck, live artifact, template) | **Design tab**: a new tab kind. A design is a folder `design/<name>/` in the worktree with `index.html` and `design.json` (kind, device, rounds, comments)    | Tab registry `src/shared/workspace-layout/tab-groups/tab-types.ts`; agent launch; works for folder workspaces and remote hosts because it is just files | Tab, folder format, file watcher                                                        |
| Agent that generates the design                            | The workspace's own agent, taught by a bundled `forca-design` skill                                                                                           | Skill install `src/main/skills/bundled-skill-install/`; per-session instructions (`resolveSessionInstructions`, see `shared-memory.md`)                 | Skill + prompt composer                                                                 |
| Prompt order (the "secret sauce")                          | Port OD's order: rules → ask-first discovery → memory → `DESIGN.md` package → craft rules → template skill                                                    | —                                                                                                                                                       | Study `apps/daemon/src/prompts/system.ts`, `discovery.ts`, `docs/prompt-composition.md` |
| Question forms and "directions"                            | Agent asks a native form in the Design tab only when an answer changes the result; 5 starting directions                                                      | Orchestration ask/reply `src/shared/orchestration/mailbox/`                                                                                             | Form UI                                                                                 |
| Live preview + device frames                               | Sandboxed `srcdoc` iframe with web / phone / tablet / desktop frames                                                                                          | Chat visuals frame, CSP and theme (`NativeChatVisualFrame.tsx`, `src/shared/native-chat/visuals/`); viewport presets `browser-viewport-presets.ts`      | Frame art, preview toolbar                                                              |
| Decks (slides, notes, paging)                              | Same deck message protocol (`deck-ready`, `slide-state`)                                                                                                      | —                                                                                                                                                       | Deck mode in the tab                                                                    |
| Click to edit text                                         | Edit bridge that patches the HTML source                                                                                                                      | —                                                                                                                                                       | Port `apps/web/src/edit-mode/` idea                                                     |
| Tweaks panel                                               | **Native** sliders for the design's CSS variables (accent, type scale, density, radius, theme). Better than OD, where the agent has to write the panel itself | —                                                                                                                                                       | Read variables from `design.json`, live-set them in the iframe, "keep" writes them back |
| Design systems (151 brands)                                | `DESIGN.md` + `tokens.css` per repo; a library to start from                                                                                                  | —                                                                                                                                                       | Library, picker, lens in the right sidebar                                              |
| Design system from a URL                                   | Open the site in the browser pane and read **computed** styles, fonts and logos through CDP. Stronger than OD, which only fetches raw HTML/CSS                | CDP commands `src/main/browser/cdp/`                                                                                                                    | Extractor + one agent pass that writes `DESIGN.md`                                      |
| Design system from code                                    | Read Tailwind config, CSS variables, `components/ui`                                                                                                          | —                                                                                                                                                       | Extractor                                                                               |
| Anti-slop lint                                             | Native linter run on each save; P0 problems go back to the agent                                                                                              | —                                                                                                                                                       | Port `craft/anti-ai-slop.md` + `lint-artifact.ts` rules                                 |
| Design Jury (5-judge critique)                             | Headless judge run after each round; scores shown in the tab; revise until 8.0, max 3 rounds                                                                  | One-off agent runs `src/main/text-generation/`                                                                                                          | Judge prompts, score UI                                                                 |
| Pinned comments, drawing, "send to agent"                  | Comments pinned to elements by a stable `data-fd-id`, kept in `design.json`, sent as one agent message with screenshot                                        | Element grab `src/main/browser/element-grab/`, annotate + delivery `browser-pane/annotate/`, diff-comment model                                         | DOM anchors that survive reloads                                                        |
| Export HTML / PDF / PNG / ZIP                              | Built in                                                                                                                                                      | `cdp-print-to-pdf.ts`, `cdp-screenshot.ts`, `cdp-full-page-screenshot.ts`, `src/main/lib/html-to-pdf.ts`                                                | Export menu                                                                             |
| Export PPTX                                                | pptxgenjs from slide screenshots; editable PPTX through `dom-to-pptx` (MIT)                                                                                   | —                                                                                                                                                       | Deck exporter                                                                           |
| Export MP4                                                 | Later. HyperFrames is an Apache library (not OD), or CDP screencast frames + ffmpeg                                                                           | Screencast `src/main/browser/cdp/screencast/`                                                                                                           | L                                                                                       |
| Share link                                                 | Publish to the existing Artifacts service                                                                                                                     | `src/main/artifacts/artifact-publisher.ts`, `ArtifactPublishButton.tsx`                                                                                 | Publish button in the tab                                                               |
| Image generation                                           | Generalize the avatar image runner (it already drives Codex/Grok/Antigravity to make images); add own API keys later                                          | `src/main/avatar-generation/avatar-image-agent-run.ts`                                                                                                  | Generic image run                                                                       |
| Memory ("defaults accumulate")                             | Design preferences become shared-memory facts; comments can become proposed rules the user keeps or drops                                                     | `fleet/plans/shared-memory.md`                                                                                                                          | Rule proposals from comments                                                            |
| Handoff to code                                            | Not needed: "Build it" sends the design file to the same agent in the same worktree                                                                           | Agent prompt delivery                                                                                                                                   | Button                                                                                  |
| Deploy (Vercel / Cloudflare Pages)                         | Later, through the user's own CLIs                                                                                                                            | —                                                                                                                                                       | Optional                                                                                |
| Team collab (OD Cloud)                                     | Skip. Forca's mobile app, remote hosts and share links cover review                                                                                           | Mobile chat visual frame                                                                                                                                | —                                                                                       |
| OD Cloud models, billing, What's New feed                  | Skip                                                                                                                                                          | —                                                                                                                                                       | —                                                                                       |

## Forca-only features (OpenDesign can't do these)

These are the five prototypes from the brainstorm. They sit on top of the engine above.

1. **Live redesign lens.** Point at a section of the running app in the browser pane, get 3
   variants drawn over the real page, accept one, and the agent edits the real component. The lens
   then checks the result matches.
2. **Brand guardian.** Every agent launch gets the repo's `DESIGN.md`. Off-brand values are flagged
   inside the diff review with a "Fix to brand" button.
3. **Variant arena.** One brief runs on many agents × many design systems in parallel worktrees.
   The jury scores them, and you compare, remix and promote the winner to a PR.
4. **Brief to ship.** One board card goes from issue → design → review gates → build → visual
   check → PR.
5. **Design tab** with a shared agent session, live tweaks and "Send to phone".

## Build order

| Phase | What                                                                                                                     | Size |
| ----- | ------------------------------------------------------------------------------------------------------------------------ | ---- |
| 1     | Design tab, folder format, preview with device frames, `forca-design` skill with the ported prompt order and craft rules | M    |
| 2     | `DESIGN.md` per repo: library, extract from code and URL, inject into every agent (brand guardian part 1)                | M    |
| 3     | Quality: linter, Design Jury, question forms                                                                             | M    |
| 4     | Review and edit: pinned comments, click to edit, native tweaks, phone review                                             | M    |
| 5     | Export and share: HTML, PDF, PNG, ZIP, publish; deck mode + PPTX                                                         | M    |
| 6     | Forca-only features: live lens, brand guardian diff flags, arena, brief to ship                                          | L    |
| 7     | Media: images, then video                                                                                                | L    |

Phase 1 alone already replaces the main reason to open OpenDesign: brief in, good-looking page out,
in your worktree.

## Content we copy

The repo is Apache-2.0. Keep a `NOTICE` file and each item's own license.

| Content                                                           | Plan                                                                                                                                             |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `craft/*.md` (12 rule files, incl. `anti-ai-slop.md`, MIT origin) | Copy first. Small and high value                                                                                                                 |
| `design-systems/` (153, 31.8 MB)                                  | Copy a curated set (~20) first, English `DESIGN.md` + `tokens.css` only. Brand names are trademarks: label them "inspired by", never as official |
| `design-templates/` (115, 38.5 MB)                                | Copy the core prototype and deck templates. Several are MIT from other authors: keep their credit                                                |
| `skills/` (169)                                                   | Pick by need. About 35 carry their own license (GSAP, taste skills): check each                                                                  |
| Image / video templates                                           | Many are CC-BY-4.0: per-item credit required. Later                                                                                              |

Size matters: ship content as a downloadable pack, not inside the app bundle.

## Risks

- **Quality.** The output is only as good as the prompts. We must study and port OD's prompt order,
  discovery rules and craft rules carefully, then compare outputs side by side.
- **Each agent CLI takes extra instructions differently.** Start with Claude and Codex.
- **Remote hosts.** Design files live on the host. The preview needs the file content sent to the
  desktop.
- **Agent-written HTML is untrusted.** Keep the preview sandboxed, as chat visuals already are.
- **Fork rules.** All new code under `src/main/fleet/design/` and `src/renderer/src/fleet/design/`.
  Upstream gets tiny hooks only: one tab type, one Cmd-J command, one skill entry.

## Round 2 decisions (2026-12-13, Fable design pass)

Prototypes and full notes: chat scratch folder `native-design/{design-tab,quality-engine,design-systems,forca-only}/`
(`index.html` + `DESIGN-NOTES.md` each). Codex review is pending (its usage limit was hit).

### Design tab

- **One agent session, two views.** The tab's thread is a chat view of the worktree's own agent
  session; a "Chat / Terminal" switch shows the raw turns. The agent that designs is the one that builds.
- **One tab shows one design.** A toolbar switcher lists every `design/*` folder. No new sidebar.
- **Agent ↔ tab through files plus one command:** `design.json` and `forca design ask` (waits for the
  answer). Works for any agent CLI and on remote hosts, with no MCP server.
- **Hand work costs no agent turn:** native tweak sliders (agent lists CSS variables in `design.json`;
  "Keep" patches `:root` and shows the diff), click-to-edit text, pinned and drawn comments.
  Comments wait as drafts, then go as one message with a screenshot. Hand edits are named in the
  next message so the agent does not overwrite them.
- **Pins anchor to `data-fd-id` + a position inside the element**, so they survive reloads and rounds.
- **Rounds are snapshot files, not commits** (folder workspaces have no git). One wipe-compare tool
  for round vs round and for design vs built page.

### Quality engine

- **One prompt composer** (`composeDesignPrompt()`), two delivery adapters (Claude Code skill,
  Codex `AGENTS.md` block). OpenDesign's two prompt builders drifted; Codex said the same.
- **Measure in a real browser, judge only taste.** CDP checks at 390 / 768 / 1200 px: sideways
  scroll, contrast, clipped text, tap size, layout shift, brand font loaded, off-token colours.
- **The designer never grades itself.** One cheap headless judge run per round, fresh context,
  screenshots + measured facts only. Rubric: layout 25, brand fit 20, accessibility 20 (computed),
  words 15, character 20. Every score must name an element.
- **Ship rule:** composite ≥ 8.0, no P0, no dimension < 6.0. Max 3 rounds; stop if a round gains < 0.3.
- **Cheap first:** Forca auto-fixes safe issues; open P0s go to the agent as one message.
- **Quiet UI:** one chip (`8.5 Ready`); the round inspector opens on click. Overrides are saved.
- **Measured over time:** 24 fixed briefs per skill change; a change ships only if scores hold.

### Design systems

- **Three files in `design/system/`:** `DESIGN.md`, `tokens.css`, `manifest.json`. Keep OpenDesign's
  token names so their packs import by copying a folder. Editing either file updates the other.
  Versions = git history + an integer `version`.
- **Read live sites through the real browser** (computed styles, forced `:hover`, emulated dark mode,
  contrast). Every token keeps its evidence (element count, file and line).
- **`bindings` map tokens to the repo's own names** (`--accent` → `bg-primary`), so drift fixes use them.
- **Agents get a 9-line brand card on every launch**; the full guide only for UI work.
- **Drift = OKLab distance to the nearest token.** Near match: fixed with no model call. Far: the user decides.
- 12 starters in the app, the rest as a downloadable pack. Look-alikes say "Inspired by", no logos, font names only.

### Forca-only features

- **Live redesign lens is the flagship.** The four features are one loop sharing a `DesignRun`
  record: Guardian = rules, Arena = explore, Lens = decide on the real page and prove, Ship = gates.
- **Proof compares computed style values on `data-fd-id` anchors, not pixels.** Live data
  (`data-fd-data`) is skipped. `proof.json` re-runs on later diffs, so the design keeps guarding the code.
- **One agent run writes all 3 variants** (about a third of the cost, more variety).
- **Variants replace the element in the page flow** (shadow root, original hidden), so nothing drifts.
- Smallest wow version: pick → one run, 3 variants → in-flow swap → accept → proof. Local, React dev builds only.

### Updated build order

1. Design tab + folder format + preview + `composeDesignPrompt()` + craft rules.
2. Design systems: `design/system/`, starters, read from code and live site, brand card on launch.
3. Quality engine: browser checks, linter, auto-fix, judge.
4. Review: pins, drawing, click-to-edit, tweaks, rounds compare, phone.
5. Live redesign lens (flagship) with proof.
6. Export and share; deck mode; PPTX.
7. Guardian diff flags → Arena → Brief to ship.
8. Images, then video.

### Owner decisions (2026-12-13)

1. **Design systems nest, and it feels natural.** A repo can have one system at the root and one per
   app. The closest `design/system/` above a file wins. An app system can say `extends` in its
   `manifest.json` and change only a few tokens (for example its own accent), inheriting the rest.
   - Forca finds the apps itself (package.json workspaces, `apps/*`, `packages/*`). When you create a
     system inside an app, it asks once: "Start from the repo's system, or start fresh?"
   - The Design System lens shows which system applies to the open file, as a breadcrumb
     (`Repo › Admin app`), and marks inherited vs changed tokens.
   - The brand card each agent gets, the drift checks and the Lens all use the system for the files
     being changed. One change touching two apps is checked against each app's own system.
2. **Agents with no instruction channel get a managed section in their `AGENTS.md`.** Forca writes
   it between clear start/end markers, updates only that block, and never touches the rest of the file.
3. **"Fix to brand" asks the running agent.** Forca sends one message with each finding (file, line,
   the off-brand value, the right token and the repo's own name for it). The agent makes the edit,
   so it stays the only writer in its worktree. If no agent is running, Forca offers to start one.
4. **Forca starts the dev server when a check needs it.** It reuses one that is already running
   (Forca's port detection), else runs the repo's dev script in a visible terminal tab, waits for the
   port, and reuses it for later checks. The user can set the command per repo.
5. **The Lens works without source lines.** With a React dev build it shows the component and line.
   Otherwise it sends the agent the selector, the element's HTML, the screenshot and a text search
   hint, and the agent finds the file itself. The label then says "Source: agent will locate".
6. **The judge is configurable** (Settings → Design → Judge). Default: if two AI vendors are signed
   in, use one different from the designer's (Claude designs → OpenAI judges, and the other way).
   With only one vendor, use a small model from the same account.
