# Port all nine looks into the place prototype (2026-11-06)

**Founder:** "add them all to the one prototype for the user to choose between them". Chat answers stay **sans** in every look; serif is for titles only.

- **Source:** `.work/feel/look/index.html`, looks 0 to 8. Each look's CSS block is marked `/* ===== Look N · Name ===== */`, and there is a looks list near line 596.
- **Target:** `.work/shape-presets/place-prototype/`. Read the section map at the top of `index.html` first, then `.work/ask-composer/PORT-BRIEF.md` for how earlier ports hooked in: `hook(name, fn)`, `ACT`, classic scripts in one global scope, new files in `more/`.

## What to build

1. **New files `more/looks.css` and `more/looks.js`**, loaded like the other `more/*` files.
   - Each look is a `data-` attribute on the root, for example `:root[data-wlook="7"]`.
   - All of a look's rules are scoped under that attribute.
   - Translate the looks page's stand-in selectors to the prototype's real ones: sidebar, toolbar, tab strip, Project page, New Tab box, Chat panel, palette, menus, Settings.
   - Look 0 is today's prototype, with no extra rules.
2. **The choice:** in Settings › Appearance, add a row near the top. Do not use the word "Look": Settings already has a "Look" row for Reading view text, in `secAppearance` / `S.look` in `more/settings.js`. Use the label **"Window style"** and keep the state in a new key such as `S.wlook`.
   - Show each style as a small real rendered thumbnail plus its name, not a text list. Use the same names as the looks page, but call look 0 **"Classic"**.
   - Hide the "set aside by the judges" notes. Those are for the founder, not for people.
   - Switching applies at once. No layout shift: every style keeps the same sizes and positions, only materials, colours and type change. Measure this.
3. **Default: 7 Harbour glass.** Classic stays one click away.
4. **Light and dark, and every window layout** the prototype has (Sidebar only, Tab strip, and the others). Each style must work in all of them.
5. **Reduce Transparency:** glass styles fall back to solid, as the looks page does.
6. **Moments are out of scope.** The founder is still choosing them in a separate round. Port only the static looks and the plain glass fade of the New Tab box in 7, plus 8's one-time rim warm-up if it is part of the look itself.

## Rules

- Don't touch:
  - `.work/feel/moments/`, which another builder owns;
  - `.work/browser-redesign/*`, `scripts/ux`, `TRACKER.md`, `competitors/` and `hero-worlds-colour`, which belong to another session.
- Banned on-screen words:
  - AI, Steward, Persona;
  - Agents, except "Agent Runs" and "Outside agents";
  - Thread or threads, Sweep, Connectors, magic, workspace, Reader mode;
  - "Ask" as the chat name (but "Ask first" is fine);
  - "tools" for setup items.
- Sample sites stay fictional, on `.example` hosts. Today in the prototype is Wed 4 Nov 2026.
- Plain simple words on screen.

## Checks

- Run the prototype sweep driver: the first `*sweep*` or `*drive*` `.cjs` in `/private/tmp/claude-501/-Users-afurculita-Developer-workspace/669f078a-2f9a-4369-9078-9bef71cddd77/scratchpad/build-w/`. Run it from `/Users/afurculita/Developer/dunton`, where `playwright` resolves. Last time it gave 115 steps with no errors. Run it once with the default style and once with Classic.
- Add a check that every style × light and dark × each layout shows no page errors and no sideways scroll, and that the main boxes keep the same positions (no layout shift).
- Save one montage per style (light and dark, Sidebar only) to `.work/feel/look/shots/port/`, as JPG.

## Report

Your final message:
- what you built;
- the files you touched;
- any look that didn't translate cleanly, and why;
- the check results.

At most 250 words. Plain simple English.

CONTEXT ECONOMICS: `index.html` is about 150 KB. Read it with Grep and offset+limit, never whole. Batch tool calls. Never commit.
