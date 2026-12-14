# One prototype: the builder contract

**API 1 (frozen 2026-10-28).** Changes after this date go through `core/REQUESTS.md` (§ 16) and bump the version.

Open `one/index.html` by double-click. Everything is a classic script: no modules, no `fetch()`, no iframes.
Reference ports: `ports/03-home.d.*` (a page) and `ports/07-command.d.*` (an overlay over the address).
A third port, `review/api/regression/10-switcher.e.*`, proves the contract: it was built from this file alone.

## 0. Glossary

| Word | Means |
| --- | --- |
| frame | the browser window around the page: address field, tabs, menus, toast. Core owns it |
| layout | one of four: `strip` (Tab strip), `vtabs` (Vertical tabs), `onerow` (One row), `sidebar` (Sidebar) |
| view | one of the 47 sitemap screens (`core/views.js`), id like `22-external-link` |
| variant | one author's version of a view, named by a letter (`a`–`i`), or `core` |
| state | one moment of a variant (`rest`, `ask`). The review panel steps through them |
| quiet state | the state the person sees most; Heft gates and felt review use it (`quietState`) |
| task state | the state where the view does its main job (`taskState`) |
| slot | where the frame puts a view: `page`, `overlay`, `side-panel`, `band`, `dialog` (§ 5) |
| surface | a measured box; every slot is one (`data-surface`) |
| summon | open a view over the current one without routing (the palette over a page) |
| primary view | the view the link (`#/view/letter`) names. Routing to a new one closes summoned views |
| space | a place on one Profile, with its own tabs; it may hold one Project (§ 5c). Switching keeps every space's tabs |
| Profile | Studio or Personal: sign-ins, extensions, its own Window |
| Sign-in | another account on a website inside one Profile, named by job (Admin, Client A, Viewer); passwords, history and bookmarks stay the Profile's. Internal name Persona, never shown (founder, 2026-10-28; `kit/vocabulary.json`) |
| Reader mode | the browser's reading view (view `70-lens`, ⌃⌘R). Never "Reading view" or "Reading mode" |
| setting row | one row of `core/settings.js`, id like `links.external` |
| scope | where a stored value applies: `browser` › `profile` › `space` › `project`, plus `site` |
| effective value | what the person gets right now, after every scope is resolved |
| moment | a time a person needs a setting, written in a `.paths.js` file (§ 13) |
| Heft | how heavy a surface feels, 0–100, from DOM measures (`scripts/ux/heft-core.js`) |
| Reach | how fast a person finds and changes a setting in place, 0–100 (`scripts/ux/reach.cjs`) |
| replica | a copy of a real browser at rest (`scripts/ux/calib/`), the reference for the rest rule |
| frame look | a round-1 identity look applied to the frame (`Dunton.frameLook`, § 15) |

## 1. Your files and lanes

| Who | Letters | Writes only |
| --- | --- | --- |
| Fable | a, b, c | `views/<cluster>/*.{a,b,c}.*`, `ports/*.{a,b,c}.*`, `views/_shared/fable.<cluster or view name>.*`, `NOTES-fable.md` |
| Opus | d, e, f | the same with d, e, f and `opus`, `NOTES-opus.md` |
| Astra | g, h, i | the same with g, h, i and `astra`, `NOTES-astra.md` |
| Integrator | core | `core/*`, `../kit/*`, `tours/*`, `scripts/ux/*` |

- One file per variant: `views/routing/22-external-link.d.js`, with `.css` and `.paths.js` beside it.
  A cluster module that defines several views is also fine: `views/routing/routing.d.js` (+ `.css`, `.paths.js`).
- **Shared files are always `views/_shared/<author>.<cluster or view name>.<ext>`**: `fable.glance.js`, `opus.splits.css`,
  `fable.spaces.js`. Never a bare `fable.js` or a letter file `a.js`: one author works in up to eight clusters at once.
  `verify.cjs` refuses any other name ("SHARED NAME").
- The core records which file registered each variant. Measures hash that file, its `.css` and `.paths.js`, and the
  shared files of its own view and cluster (`<author>.<view name>.*`, `<author>.<cluster>.*`), so an edit to them makes the
  variant's ledger rows stale and an edit to another lane's shared file does not. Using another shared file? List it:
  `shared: ['opus.workbench.js']` in `Dunton.view`.
- Ports keep their round-1 letter: `ports/10-switcher.e.js`.
- Never edit `core/files.js`. `verify.cjs` regenerates it from the folders.
- Need anything in `core/`, `kit/` or `settings.js`? Append a request to `core/REQUESTS.md`. Do not patch around it.

## 2. Register a variant

Every variant file ends with one call:

```js
Dunton.view({
  id: '22-external-link', variant: 'd',          // view id from core/views.js; a letter from your lane
  name: 'Quiet chip',                            // shown in the review panel
  states: [{ id: 'rest', label: 'Link arrives' }, { id: 'ask', label: 'Ask each time', needsAI: 'acts' }],
  // a state may start from its own tabs: { id: 'launch', label: 'Launch', tabSet: 'empty' } (day1 · month3 · one · empty;
  // a tabSet in the link wins)
  quietState: 'rest', taskState: 'ask',          // default: the first and the second state
  slot: { default: 'band', ask: 'dialog' },      // or one string for every state. § 5
  layouts: ['strip', 'vtabs', 'onerow', 'sidebar'], // default: all four. Others show a "not built for this layout" card
  settings: ['links.external'],                  // rows you offer in place; each needs a moment in your .paths.js
  keys: ['Escape', 'Enter'],                     // chords you handle while you are on screen (§ 6)
  keyUps: ['Alt'],                               // key releases you handle (onKeyUp)
  summonKeys: ['Alt+Space'], summonState: 'open', // chords that open you from anywhere (optional)
  // or one state per chord: summonKeys: { 'Meta+J': 'letter', 'Shift+Meta+S': 'capture' } (no summonState then)
  windowKeys: ['Meta+W', 'Meta+L', 'F6'],         // a summoned window-like view (a Glance): frame chords it takes while focused (§ 6)
  notOffered: { 'home.pictures': 'keeps no pictures' }, // an owned row this variant has nothing to change for (§ 8)
  shared: ['opus.workbench.js'],                 // other views/_shared files this variant loads (§ 1)
  tabTitle: 'Project Knowledge',                 // a page view's tab title (default: the sitemap title)
  familiar: 'chrome',                            // chrome | safari | arc | new (feeds the "Most familiar" preset)
  mount(ctx) {
    // draw into ctx.root; listen with { signal: ctx.signal }
    return { setState(id) {}, update() {}, onKey(combo, event) { return true; }, onKeyUp(combo, event) {}, onCancel(why) {}, unmount() {} };
  },
});
```

A definition is refused, with a visible notice, when any of these is true. A refused variant never half-loads.

- an old API 0 key is present: `rest`, `main`, `where`, `needs` (renamed `quietState`, `taskState`, `slot`, `needsAI`);
- a state id is listed twice, or `needsAI` is not `answers` or `acts`;
- `quietState`, `taskState`, `summonState` or a `slot` key is not a state id;
- a slot is not one of § 5, or a state has no slot and there is no `slot.default`;
- `layouts` is empty or names an unknown layout;
- a `settings` id is not in `core/settings.js`;
- a key breaks the grammar or is reserved (§ 6), or a summon key already opens another view;
- the same `id` + `variant` is registered twice;
- a key in `keys` or `summonKeys` is assigned to other views (§ 6), or a `windowKeys` chord is not one of § 6's window keys;
- `notOffered` names a row this view does not own, a row also in `settings`, or gives no reason;
- `shared` is not a list of `<author>.<name>.<ext>` file names; a state's `tabSet` is not a known set.

States default to the sitemap labels in `core/views.js` (ids are slugs of the labels).
`needsAI: 'answers' | 'acts'` means the state only exists with that master switch on. With it off, a link to the state
shows the frame's "needs … on" card, and a summon shows a toast instead. CI measures such states with `config=heaviest`.
A Run-only view (`Dunton.RUN_ONLY_VIEWS`: 50, 51, 52, 53, 17d) never mounts with Runs off. Every state shows the unavailable card, and the tab says "Turned off". You need no Runs check of your own in these views.

**A tab's title is its page heading** (founder, 2026-10-30). The frame reads the page's `<h1>` and follows it when it changes, so give a page view one `<h1>`. `heading` in `views.js` is the fallback, and a variant's `tabTitle` is used only by a page with no `<h1>`. A heading that is a question or a sentence names its tab with `data-tab-title="Set up"` on the `<h1>` (build 7). Settings keeps its one-word name; Home is "Home" except a Project's page, which takes the Project's name (ux3 cleanup).

## 3. Lifecycle

One sequence for every change. No view hears the intermediate steps.

1. **Route** (the link changed): the router applies the review axes and the context (space, Profile, Project) silently.
2. The frame redraws its chrome.
3. The frame shows the primary view:
   - the same variant stays mounted: its `ctx` fields are refreshed in place, then `update()` runs if any context
     field changed (§ 4, "kept current"), then `setState(state)`;
   - a different variant: every view unmounts (summoned ones too), then `mount(ctx)`, then `setState(state)`.
4. **Context change outside routing** (a setting, a space switch, a Profile switch): every mounted view gets its `ctx`
   refreshed; `update()` runs where a field changed. `setState` does not run.
5. **Unmount**: `unmount()` runs, then the frame empties `ctx.root` and aborts `ctx.signal`. Listeners you added
   through `ctx` end with the signal.

- The frame never rebuilds a view that stays. Your typed drafts and focus survive unless your own `update()` redraws
  them: keep drafts in your own model and redraw from it.
- `setState` may run more than once with the same id (a reviewer re-renders). It must be idempotent.
- `ctx.shell.spaces.activate()` and `ctx.settings.set()` inside `setState` are allowed; step 4 runs after them. A
  space a view switches to inside its own `mount`, `setState` or `update` is its fixture: the view arranges the page.
  From a person's click or key, the frame shows that space's selected tab (§ 4 `spaces.activate`).

## 4. `ctx`

Lifetime: one `ctx` per mount. It lives until `unmount()`. Fields marked "kept current" are overwritten in place before
`update()` and `setState()`. Read them when you draw; never copy them into your own state.

| Field | What it is |
| --- | --- |
| `root` | your slot element, tagged `data-view` and `data-variant`. A container query box (§ 9). In the `dialog` slot it is 480 px wide (capped by the window); set `ctx.root.style.setProperty('--dn-dialog-w', '560px')` for another width. In the `side-panel` slot it is 360 px (300 px at ≤ 1024); `--dn-panel-w` sets another |
| `view` | `{ id, variant }` |
| `state` | the current state id (kept current) |
| `input` | the words the person typed that came with this move (`ctx.go(view, { state, input })`, link part `input`), or `null`; kept current. The same as `Dunton.input()` |
| `summoned` | `true` when you were summoned over another view; `ctx.close()` then dismisses you |
| `summonedBy` | the chord that summoned you (`'Alt+Space'`), or `null` (a click, `ctx.summon`, a route) |
| `data` | `DuntonData`, the fixtures in `kit/data.js`. Read only |
| `clock` | the fixture clock. Never call `Date.now()` |
| `signal` | an `AbortSignal` that aborts at unmount |
| `bounds()` | `{ width, height }` of your slot in CSS px, now. Use it for layout maths, not `innerWidth` |
| `layout` | the layout: `strip` · `vtabs` · `onerow` · `sidebar` (kept current) |
| `newTabShows` | what ⌘T opens: `'home'` or `'palette'` (kept current) |
| `runAccess` | what the grant holds: `'read-only'` shown as "Read and fill" (the default, `Dunton.RUN_ACCESS_DEFAULT`, founder 2026-10-31) or `'may-send'` shown as "Also send". It comes from the grant (§ 12), not from the link; the review panel's switch writes the grant. Pick the fixture with `data.accessExamples[ctx.runAccess === 'read-only' ? 'readOnly' : 'withSending']`; `data.lease.scope` follows it. Kept current |
| `ai` | `{ answers, acts, on(featureId) }`. `on` is false when the feature or its master is off (kept current) |
| `theme`, `density`, `greyscale` | review axes: `cream`/`ink`/`paper`, `comfortable`/`compact`, boolean. Style with tokens; never branch on theme (kept current) |
| `windowSize` | `{ width, height }` of the simulated window (kept current) |
| `profile`, `space`, `project` | the current Profile, space and Project objects from `data` (kept current). `project` is `null` when the space has no Project: then the view is a plain browser and shows no Project (§ 5c). It is the only check of "how much Dunton shows": there is no level setting (ux4) |
| `contextIds` | `'<profile>\|<space>\|<project>'`, handy as a cache key (kept current) |

| Method | Arguments → returns | Notes |
| --- | --- | --- |
| `go(viewId, { state, variant, input })` | → nothing | routes; the link changes, your view may unmount. `input` carries the words the person typed (the ⌘K "Start a Run: “…”" row) to the target's `ctx.input`; any move that does not name it drops it |
| `back()` | → nothing | history back |
| `close()` | → nothing | summoned: dismiss (focus returns to the invoker). Primary: route to your `quietState` |
| `summon(viewId, state?)` | → `true` if it opened | opens that view's current variant in its slot over you. `state` defaults to its `summonState`, else `taskState` |
| `setRunAccess('may-send' \| 'read-only')` | → nothing | changes what the live grant holds; views refresh. `DuntonKit.accessPicker` calls it for you |
| `openMenu(items, { at, label, onPick })` | → `{ close() }` | § 7 |
| `openSettings({ search, setting, scope })` | → nothing | opens Settings, filtered by `search`, or on row `setting`: its list opens, it scrolls into view and focus lands on its control. `scope` (`browser`, `profile`, `space`, `project`) chooses the row's scope |
| `toast(text, { undo, action, at })` | → nothing | the frame's one toast. `undo` is a function; the toast shows Undo. `action: { label, run }` adds one button; `at` places it by an element |
| `contentRegion(kind, spec)` | → a new element | a region of the person's content, filled by the core. Append it where you want; never change its inside. § 10 |
| `aiTurnOnPlace('shape-question')` | → a new element | the only place outside Settings where a control may turn AI on; issued only to `00-first-run` and `08-shape`. § 8 |
| `announce(text)` | → nothing | the screen-reader line |
| `settings.*` | | § 8 |
| `shell.*` | | below |

`ctx.shell` drives the frame. Rects are in **window coordinates**: px from the simulated window's top-left corner,
the same box `position: absolute` uses in the `overlay` slot.

| Member | Arguments → returns | Notes |
| --- | --- | --- |
| `address.element()`, `address.input()` | → the address box and its `<input>`, or `null` | read only; never restyle them |
| `address.rect()` | → `{ x, y, width, height }` or `null` | window coordinates |
| `address.focus()` | → nothing | focuses and selects the field |
| `address.setText(text)`, `address.restoreText()` | → nothing | show a draft; put the tab's URL back |
| `address.on(type, fn)` | → nothing | DOM events (`input`, `keydown`, `focus`, `blur`) on the address input; ends with your signal |
| `address.onMove(fn)` | → nothing | called when the chrome moves (layout, width, density); re-place anything you anchor to the address |
| `page.rect()` | → `{ x, y, width, height }` | the page box in window coordinates |
| `tabs.list()` | → `[{ id, title, url, site, view }]` | the current space's tabs, in order |
| `tabs.activeId()` | → tab id or `null` | |
| `tabs.activate(id, { route })` | → `true` if done | selects the tab like a click. `{ route: false }` = `tabs.select(id)` |
| `tabs.select(id)` | → `true` if done | selects without routing: address, Back and Forward follow it; mounted views stay |
| `tabs.close(id, { silent })` | → `true` if done | closing the last tab is refused. `silent`: no toast, no Undo (a view setting up its starting tabs). Closing a Thread tab says the Thread is still in the Project |
| `tabs.open({ title, url, site, kind, glyph, phrase, tooltip, streaming, placeholder, fromRect }, { background })` | → the new tab id | opens and selects it, unless `background` or `placeholder` (`'waiting'` · `'failed'`: a dashed tab not loaded yet). `fromRect` flies a ghost from that rect to the tab |
| `tabs.update(id, { title, glyph, phrase, tooltip, streaming, placeholder })` | → `true` if done | only tabs' look; `placeholder: null` promotes a placeholder |
| `tabs.note(id, { icon, text, actions: [{ label, run }] } \| null)` | → `true` if done | a one-line notice on that tab's own page, shown whenever it is selected (at most two actions); `null` clears |
| `tabs.move(id, spaceId)` | → `true` if done | moves a View to another space; it keeps its history |
| `tabs.rect(id)` | → `{ x, y, width, height }` or `null` | the tab's box in window coordinates; `null` when it is not on screen (overflow, collapsed side) |
| `tabs.onActivate(fn)` | → nothing | `fn({ id, title, url, site, view })` runs when a tab is picked; return `true` to keep your view mounted (a split that holds the tab). Ends with your signal |
| `page.onLink(fn)` | → nothing | `fn({ url, title, element, rect, how, inGlance })` for links inside a web page; `how`: `click` · `alt-click` · `new-tab-click` · `enter` · `alt-enter`. Return `true` to take the link |
| `page.onNav(fn)` | → nothing | `fn('back' \| 'forward' \| 'reload')` from the frame's buttons and ⌘[ ⌘]; return `true` to take it (the focused pane of a split) |
| `anchor(name)` | → `{ x, y, width, height }` or `null` | a chrome control to place things against, in window coordinates. Names in § 5b |
| `place(el, { under } \| { sheet, width } \| { from, beside, width } \| null)` | → nothing | the placement rule (§ 5b): a notice under its sidebar row, a sheet centred over the page, or a popover from its control. The frame keeps it placed |
| `desktop({ site, title, url } \| null)` | → nothing | a second window on the desktop (a window Glance); the main window shows inactive |
| `previewLayout(layout \| null)` | → nothing | shows the frame in another layout while you are mounted (a Shape question) |
| `asks.current()`, `asks.claim(id)`, `asks.release(id)` | → id · `true`/`false` · nothing | one ask on screen at a time (a card that asks the person something); `ctx.ask` holds the current one |
| `spaces.rename(id, name)`, `spaces.move(id, beforeId)` | → `true` if done | the plate, the switcher and every view redraw |
| `spaces.retire(id)` | → `{ undo() }` or `null` | the last space cannot be retired; the window moves to another space of the same Profile |
| `spaces.makeProject()` | → `true` if its step opened | "Make this a Project…" for the current space (§ 5c): the frame's one step names the tabs it will hold, then makes it with Undo. `false` in a space that has a Project and in a Run window. A plain-space view offers this, never a setting |
| `spaces.list()` | → `[{ id, name, profile, project }]` | every space, all Profiles |
| `spaces.current()` | → space id | |
| `spaces.activate(id)` | → `{ windowChanged }` or `null` | switches space. Each space keeps its own tabs and selected tab. After a switch the address, the selected tab and the page agree (UX build 6): the page shows that space's selected tab (its view, or its web page), and a space with no open tab shows its own empty page ("<space> has no open tabs" · New tab). A view that then activates a tab or routes elsewhere still may. `windowChanged` is `true` when the Profile changed: the frame brings that Profile's Window forward and announces it; do not announce it again |
| `spaces.create({ project, profile, name })` | → the new space id, or `null` | the first space of a Project on a Profile. Then `activate` it |
| `status({ leaseShown, leaseTabs, leaseStop, leaseEnd, runtimeProblem, health, runWindow, projectProgress, pendingProject, projectWaiting })` | → nothing | frame-level status. A lease only shows while Runs is on; `leaseTabs: [titles]` hatches the grant's own tabs and marks them "Run has access"; always pass it, or the frame falls back to the 2-tab fixture. `leaseStop: { label, run }` adds a stop button to the bar while a send is on hold. `leaseEnd: fn` runs when the person presses End access in the frame's bar: stop your clock there. Only the status owner's `lease-bar` hook renders; a sibling view in a cluster follows the letter on screen. `health: { words, view, state }` (a quiet word that opens that view); `runWindow: 'r-415'` (this window is a Run's browser); `projectProgress: { value 0–1, label }` (a ring on the Project control); `pendingProject: 'talk'` (Sidebar: the title line names that Project while its space is still being picked; the caption keeps the current "Profile · space"; no Project menu until it is set up); `projectWaiting: { words: '1 decision', view, state }` (Sidebar: a quiet count after the Project name, "1 decision", that opens that view) |

Status, preview, desktop, the ask and every subscription belong to the view that set them and end when it unmounts.

**API 1.1 (2026-10-28, additive).** Also: `ctx.ask` (kept current); `ctx.toast(text, { undo, action: { label, run }, at })`
(`action` is one more button, such as Stop; `at` places the toast by an element); `contentRegion('system-sheet', { sheet:
'default-browser' | 'keychain', item })`; the identity plate is a control (it opens `10-switcher`); tab overflow shows a
counted control (Tab strip "All tabs · N", One row "+N"); frame tabs are a drag source (`text/x-dunton-tab` = tab id).
| `newTabCount()` | → number | new tabs opened in this session (the New View footer uses it) |

- **Build 8 · `page.onLink` `how`** adds `'hold'` (main button held 500 ms, moved under 6 px) and `'force'` (force
  click). A taken hold swallows its click. `alt-click` / `alt-enter` are still reported; no pick uses them (a Glance
  opens by hold, force click or the page right-click "Open in a Glance").
- **Build 8 · `data` is read only, except `data.crafts`**: 03-home/d adds a Craft on Make's "Added" (Undo removes it);
  62-library reads it for Library › Made. Shape `{ id, project, space, kind, name, from, rows, refresh, made }`.
- **Build 8 · `ctx.input`** is read by 61-downloads/d `complete` as a search query ("Search Downloads for “q”").

## 5. Slots

| Slot | Box | Stacking |
| --- | --- | --- |
| `page` | fills the window under the chrome, beside the side panel | the primary view's usual slot |
| `overlay` | the whole window, over everything; not modal | anchored pickers, the palette. Centre on the page with `.dk-on-page`, or place with `--page-x/-y/-w/-h` and `ctx.shell.page.rect()` |
| `side-panel` | the product's side panel at the page's right edge | Threads and other companions. Hidden when empty |
| `band` | a thin band under the chrome | one-line chips and offers |
| `dialog` | a box centred on the page, on a scrim the frame paints | modal questions. The frame owns the scrim and the box; you fill the box |

- **One view per slot.** Showing a view in a slot unmounts the view that was there (its `unmount()` runs).
- **Primary vs summoned.** A route replaces every view and closes all summoned ones. A summon replaces only its slot.
- **Dismiss.** Escape dismisses the top summoned view unless that view's `onKey('Escape')` handled it. Focus returns
  to the element that had it when the view was summoned. If that element is gone or hidden, focus goes to the page.
  Returning focus never summons the palette or any other view.
- **The slot follows behaviour.** `overlay`, `band` and `side-panel` are for surfaces that never take focus away from
  the page. A surface that is modal (`aria-modal="true"`, `role="alertdialog"`, a modal `<dialog>`) or keeps focus
  (Tab from its last control or Shift+Tab from its first is stopped, or it declares `Tab` in `keys`) is measured as a
  `dialog` wherever it is anchored. Put modal questions in the `dialog` slot.
- A scrim inside `overlay` is measured like any other box (it would fill the window).
- Every slot is a real box (no `display: contents`) and carries `data-surface`. Heft measures the slot you are in
  with that slot's budget (§ 12). Territory for every slot but `page` is a share of the window.

- **Build 8 · panel width.** A side-panel view may set `--dn-panel-w` on `ctx.root` to widen itself in place (62-library
  Expand; cap it so the page keeps ≥ 520 px) and must remove it on unmount (the slot is shared). The frame watches the
  page box (`ResizeObserver`) and re-places slots and placed elements; never dispatch a synthetic `resize`.

## 5b. The sidebar: regions, anchors and the placement rule (API 1.2, 2026-10-31, UX build 2 · P1)

Founder decisions D1, D3, D4 (`review/ux2/SYNTHESIS.md`). The Sidebar layout is the default. The frame draws every
region below; a view never draws chrome or reaches into it with `.fr-*` selectors. It asks through `ctx.shell`.

**Regions, top to bottom.** Only the tab list scrolls. The head, address, identity block and New tab stay put. A long
tab list never pushes them away. UX build 8: no layout has a floor or a Library button (founder 2026-11-04).

| Region | What it holds | Click |
| --- | --- | --- |
| head | window buttons · Back · Forward (only when there is a page to go forward to, as Edge does) · Reload · `···` Browser menu (full ink) | |
| address | the domain at rest ("figma.com"); the full URL on focus. The site icon (site settings) and the `address-end` hooks sit at its right end and show with the pointer or focus in the address (Arc); a hook in an on state (`aria-pressed="true"`) stays | focus summons the command box |
| identity, title line | the Project name, bold 15 px, wrapping to two lines (only a longer name ends in …); named "<name>, switch Project". Then `···` = the Project menu, named "Project: <name>" as in the other layouts; it shows on hover and focus. A space with no Project has no title line, only the caption (§ 5c). `status({ projectWaiting })` adds "1 decision" after the name (its own quiet button, it opens the view named); `status({ pendingProject })` names a Project being opened | the one switcher (`10-switcher`) |
| identity, caption | the space, bold, after the Profile's mark ("▣ KYC flow"). The Profile's name shows only where the space's name alone is not clear (another Profile has a space of that name: "General · Personal"); it is always in the tooltip and the name, "KYC flow · Studio: spaces and Profiles" (in the strip layouts the plate is "KYC flow · Studio: switch space"). UX build 6: the space is the bold word, never three nouns on one line. Right-click: a "This space" head (in a Project: this space's AI switch; with none: Make this a Project…; then the space's doors, below), then the frame block | spaces and Profiles (`11-spaces`), with the space's doors on top |
| status | the health word or the runtime problem, when a view sets one | its view |
| side entries | `side-entry` hooks (Threads, Knowledge) | |
| New tab | one fixed row | ⌘T |
| tab list | pinned tabs, then open tabs. × on hover and on focus. A Thread mark after the name. A split is one row | |

**The space's doors (UX build 8, conflict 7).** The space label's click (the `11-spaces` sheet, or the frame's own list when
that view is not built) and its right-click "This space" head both start with the same rows:

- **Set up this space…**, only in a space in a Project: summons `08-shape` state `space-setup` (variant d), a popover
  `from: 'caption'` in every layout that holds only what the space keeps (Knowledge, Files, + Add to this space,
  Security folded). The plain-space panel and the kit row (Kit ▾, Save as a kit…) wait on the founder (kits, conflict 5).
- **Library**: summons `62-library` in its slot over what you are on (its `summonState`, else `taskState`), never a
  route away. The Browser menu's "Library" row (it was "Bookmarks") does the same.
- A view that opens them uses `ctx.summon('08-shape', 'space-setup')` and `ctx.summon('62-library')`; a summoned
  sheet closes itself first so the panel's Escape returns focus to the caption.

- Hide and resize (D3): drag the right edge, 200–360 px (default 248). ⌃⌘S hides and shows the column. Hidden, the left
  8 px of the window peeks it: the column slides over the page until the pointer leaves it. The page card never moves
  while it peeks.
- The Run window: the title line reads `Run: <task>` and opens `17d-run-review`; the caption shows the dashed Run plate.
- `toolbar` hooks are not drawn in the Sidebar: the Browser menu holds Downloads and the places. A view that needs a
  chrome control for its place anchors to the Browser menu (`anchor('library')`) and adds a `menu: 'browser'` item.
- The Browser menu lists the browser's own places in every layout (UX build 8): History, Downloads, Library, Closed
  Glances, Extensions. A `menu: 'browser'` hook whose label names one of them replaces that row.
- Strip, Vertical tabs and One row keep their own chrome. The rules that are not about the column hold there too:
  the tab menu, the domain-only address, internal-page glyphs, the placement rule.
- The tab menu (right-click a tab) holds tab verbs only: Close · Reload · Duplicate · Pin · Open beside this page ·
  Move to space… · Close others, then `menu: 'tab'` hooks. The frame block (layout, Only in this space, Profile colour)
  lives in Browser menu › Frame… and on right-click of empty sidebar space.
- A Dunton page's tab shows its page glyph (`glyph` in `core/views.js`) in plain ink, never a site letter tile.
  ⌘T on an unused Home tab focuses the address; a window has one Home tab.
- A page view gets its own tab (named by its `h1`). A view that shows the current web page instead (Reader mode, a
  Project drawer over the page) sets `tab: 'current'` in `Dunton.view`: it gets no tab, the web tab stays selected
  and its address stays in the field. Leaving a page view selects the web tab the person was on last.
- A split view hands the frame its two pages, `ctx.shell.tabs.update(id, { pages: [{ title, url, site }, { … }] })`
  (`pages: null` ends it): its tab row shows both favicons and both names, and the two tabs it holds leave the list.
- In the `side-panel` slot, Escape and `ctx.close()` close the panel; the page keeps its tab.
- A space with no Project shows no Project in any layout (§ 5c): no title line, no Project control or menu, no
  switcher on ⌥Space, no drawer on ⌘J.
- `ctx.shell.desktop(...)` (another app's window) stands over the page card only, 48 px in from its left edge, never
  over the column.
- The `band` slot and the Run access bar sit inside the top of the page card, full card width (a `lease-bar` hook too). The card itself never
  moves. A tab a Run can use shows a small hatch mark after its name (title kept whole); the address is not hatched.

**Anchors** (`ctx.shell.anchor(name)` → a rect in window coordinates, or `null` when it is not on screen):
`address` · `site` · `title` (old name `project`) · `caption` (old name `plate`) · `health` · `tabs` · `active-tab` ·
`new-tab` · `menu` (the Browser menu button) · `library` (old name `floor`: since UX build 8 the Browser menu, which lists Downloads, History and Library) · `lease` ·
`bookmark` · `downloads`. In a top-bar layout `title` and `caption` are the Project control and the plate; `title` falls back
to the plate in a space with no Project. UX build 7: an anchor may have fallbacks, tried in order. `bookmark` and
`downloads` are the controls a view's hook names with `data-anchor="bookmark"` / `data-anchor="downloads"` (the star,
the toolbar Downloads button); with none on screen, `bookmark` is the address and `downloads` the Browser menu.
`ctx.shell.tabs.rect(id)` gives one tab's row.

**The placement rule (D4, UX build 6).** Three kinds of transient surface. Nothing else floats.

| Kind | Examples | Where |
| --- | --- | --- |
| notice | a permission ask, a route bubble, a grant ask, a "why" note, a short receipt about one row | under its sidebar row, at the column's inner width (column − 16 px), 4 px below the row. It may cover the rows under it, never its own row or the page |
| sheet | the switcher, a picker, a confirm sheet | centred over the page card, 48 px below its top, 640 px wide (520 px when the page is under 1000 px; page − 48 px at most), `--shadow-lg`, one radius |
| popover | the command box's list, the spaces sheet: a list that belongs to the control that opened it | from its control (UX build 6, fable-afternoon 3 and 4: a list mid-page, away from where you typed or clicked, read as unanchored). Under the control, at least the control's width: left-aligned, or right-aligned to the control when the control is narrower than the box and sits in the window's right half (UX build 7, Chrome's bubbles from their icon). `beside: true` puts it just right of a side column (Sidebar, Vertical tabs) at the control's row when the control is in that column. Kept inside the window. When the control is not on screen (column hidden) it falls back to a sheet |

Side panels are neither: they take width from the page (§ 5). Modal questions use the `dialog` slot, which is already
centred on the page.

A view asks with one call. Both kinds live in the `overlay` slot; the element must be inside `ctx.root`:

```js
ctx.shell.place(el, { under: 'active-tab' });   // a notice: any anchor name above, or { tab: '<tab id>' }
ctx.shell.place(el, { sheet: true });           // a sheet, centred over the page
ctx.shell.place(el, { sheet: true, width: 760 }); // a wider sheet (a Knowledge result); never wider than page − 48 px
ctx.shell.place(el, { from: 'address', width: 560 }); // a popover under the address field (the command box's list)
ctx.shell.place(el, { from: 'caption', beside: true, width: 520 }); // beside the Sidebar at the caption's row (spaces)
ctx.shell.place(el, { sheet: true, from: 'title' }); // a sheet in the Sidebar; a popover under its door when the door is in a top bar (UX build 7)
ctx.shell.place(el, null);                      // stop placing it (it keeps its last position)
```

- The frame sets `position: absolute`, `left`, `top` and `width` on `el` and tags it `data-placed="notice"` or
  `"sheet"`. It places it again when the chrome moves, the tab list scrolls, the column is resized or hidden, and the
  window size changes. It stops at unmount. Do not set those four properties yourself. A popover is tagged `"popover"`.
- A notice whose row is off screen (scrolled away, column hidden) goes under the address. Hidden Sidebar: 16 px in from
  the page's left edge, 320 px wide. A notice under a row in a side column (Sidebar or Vertical tabs, UX build 7) takes
  the column's inner width. Anywhere else it hangs under its anchor, 320 px wide (right-aligned under a small control in
  the right half), kept inside the window.
- Vertical tabs (UX build 7) has the Sidebar's column without the address and identity: New tab fixed on top, the
  list that scrolls (fading at the end with more tabs), the drag edge (200–360 px, default 232) and ⌃⌘S ("Hide tab
  list"). Toasts centre on the page card there too. No floor (UX build 8): the Browser menu lists the places.
- `.dk-on-page` (kit) is the CSS-only form of a sheet. `place(el, { sheet: true })` is the same box and also keeps
  the width rule; prefer it in new code.
- A notice is short: one sentence and at most two buttons, stacked when they do not fit the column.

## 5c. Projects are a place, never a mode (UX build 4, founder 2026-10-31 16:30)

There is no "How much Dunton shows" setting, no first-run level question and no "Show Projects" item. What Dunton shows
follows the place: `ctx.project` (hooks: `info.project`).

- **A space with no Project** (`ctx.project === null`) is a plain browser: no Project title, no Project control or
  menu, no Project Home sections (Home is the plain start page), no Project rows in ⌘K, no drawer, no switcher chord.
- **A space in a Project** shows it quietly: its name over the space (it opens the switcher), its page, its ⌘K rows,
  its drawer (⌘J).
- **Starting a Project** is one quiet action, "Make this a Project…": on the space's right-click (the Sidebar caption,
  the plate in the other layouts) and in ⌘K. Its one step names the tabs the Project will hold ("It holds this space's
  4 tabs: Gmail, Google Calendar, Slack, GitHub"); "Make Project" makes it in place, with Undo in the receipt. In the
  prototype the Project is the space's fixture (`DuntonData.madeProjects[spaceId]`, id `made-<spaceId>`); every view
  hears it as a context change (`update()`), as after a space switch.
- A view never asks the person to pick a level and never offers "Show Projects". To point at Projects from a plain
  space, route to the action's words ("Make this a Project…"), never to a setting.
- The window carries `data-project="<id>"` while the space is in a Project (absent otherwise), for a frame look's CSS.
- Off means gone holds for AI as before; `scripts/ux/gone.cjs` runs its plain setups in `studio-general` (no Project)
  and its Project AI setup in the default space (in a Project).

- **Build 8 · one Project page.** It is 03-home/d state `project`; its parts are `part-skills`, `part-connections`,
  `part-runs`, plus `make` and `made`. The parts and Make need Agent Runs on; Chats need Chats on. 17-workbench/e has no
  drawer: its review states cover the page and go back to the Project page.

## 6. Keys

- **Grammar:** modifiers in this order, then one key name: `Control+Alt+Shift+Meta+<Key>`.
  Key names: `A`–`Z`, `0`–`9`, `Enter`, `Escape`, `Tab`, `Space`, `Backspace`, `Delete`, `ArrowUp`/`Down`/`Left`/`Right`,
  `Home`, `End`, `PageUp`, `PageDown`, `F1`–`F12`, `Comma`, `Period`, `Slash`, `Backslash`, `Minus`, `Equal`,
  `BracketLeft`, `BracketRight`, `ContextMenu`.
  Letters are upper case. With Option held, the physical key names the chord (Option+K is `Alt+K`, not `˚`).
- **Reserved for the frame** (refused in `keys` and `summonKeys`): `Meta`/`Control` + `T`, `L`, `K`, `W`, `N`, `Comma`;
  `Control+Meta+S` (hide or show the sidebar, § 5b);
  `Control+Backslash` (review panel); `F6`, `Shift+F6` (region cycling); `Shift+F10`, `ContextMenu` (context menus);
  `Meta+BracketLeft`, `Meta+BracketRight` (Back, Forward: a split claims them with `shell.page.onNav`).
- **Assigned to views** (refused for any other view): `Alt+Space` → `10-switcher`; `Control+Meta+R` → `70-lens`
  (Reader mode); `Control+Alt+Period` and `Alt+Meta+Period` (end a Run's access) → `50`–`53` (runs views).
- **Window keys:** a summoned window-like view (a Glance) lists in `windowKeys` the frame chords it takes while focus is
  inside its slot: `Meta+W`, `Control+W`, `Meta+L`, `Control+L`, `F6`, `Shift+F6`. Its `onKey` gets them first.
- **F6 cycle:** address → access bar (while a Run has access) → selected tab → band → page → side panel → any `[data-f6-region]` inside a mounted view's slot.
- **Dispatch order on keydown:** an open menu; then mounted views, top slot first (`dialog`, `overlay`, `side-panel`,
  `band`, `page`), each only for chords in its `keys`; then summon keys of views that are not on screen; then the frame.
  `onKey` returns `false` to pass the chord on. Anything else stops it (`preventDefault`).
- While the person types in a field outside your slot, you only get chords with Control, Alt or Meta, and
  `Escape`, `Enter`, arrows and `Tab`.
- Tab-list keys (arrows, Home, End, Enter, Space on a tab) act only while focus is in the chrome.
- `keyUps`: bare modifiers (`Alt`, `Shift`, `Control`, `Meta`) or full chords. `onKeyUp(combo, event)` runs for them.
- `onCancel('blur')` runs when the window loses focus. Use it to drop a hold (a modifier you were waiting on).
- Keys inside your own field (arrows in your list) are yours: listen on `ctx.root` with `{ signal: ctx.signal }`.
  No document-level key listeners.

- **Build 8 · `Meta+J`** opens the Project page (03-home `project`) when no view's summon key claims it; nothing in a
  space with no Project.

## 7. Menus

`ctx.openMenu(items, { at, label, onPick })` opens the frame's one menu. Opening another closes the first.

- `at`: an element (the menu opens under it and focus returns to it) or `{ x, y }` in window coordinates.
- `items`: an array, or a function that returns one (it runs again after a pick that keeps the menu open). Each item:
  - `'separator'`;
  - `{ heading: 'AI in this Project: Off · Same as Studio' }`, a label row that cannot be picked;
  - `{ label, role, checked, shortcut, note, setting, ...yourFields }`. `role` is `menuitem` (default),
    `menuitemradio` or `menuitemcheckbox`. `setting` tags the item `data-setting` for Reach. `note` is a second line.
- `onPick(item)` gets your item back. Return `true` to keep the menu open; this works only for a `menuitemcheckbox` or `menuitemradio` item, or when `items` is a function. Anything else closes it, so `onPick: it => ctx.settings.set(…)` closes the menu.
- There is one Project menu, the frame's. Add to it with a `menu: 'project'` hook; never open a second menu named Project.
- The frame handles ↑ ↓ Home End, Enter and Space, Escape, outside clicks and focus return.
- Long menus scroll inside the window. `heading` and `note` are metadata text (12 px, `data-text="meta"`).

### 7a. The All tabs list (UX build 7 · B7-1, every layout)

One searchable list of this space's tabs, shared by the Tab strip, One row and Vertical tabs (Chrome's Tab search).

- Open it: any chrome button with `data-act="all-tabs"` (the frame's click handler opens it under that button), ⌘⇧A
  in every layout (under the overflow button when one shows, else under the address), or `Frame.allTabs(at)` from
  frame code (`at` = the button element, or `null`).
- Tab overflow (`fitTabs()`, Tab strip and One row): tabs never go under 72 px; the selected tab keeps at least 160 px,
  its title and its ×. Tabs that do not fit get `data-fit-hidden`, farthest from the selected tab first. One button
  `.fr-tabs-more[data-act="all-tabs"]`: Tab strip right after `.fr-tablist`, "All tabs · 40"; One row right before
  `.fr-tablist`, "20 more tabs" (never "+20", never beside New tab). Each pass replaces it, never adds a second. Its name:
  "All tabs: 40, 20 not shown". The tab kept is the selected row on screen.
- The list is a popover (`.fr-alltabs`, `role="dialog"`, "All tabs") in the menus layer: under its button, its right
  edge on the button's right edge, 360 px wide, kept inside the window. A search field on top ("Search tabs",
  focused on open) filters by title and site as you type. Under it a `role="listbox"`: one `role="option"` row per tab,
  `data-tab` = tab id, favicon or page glyph, the title on one line (… when long), the site muted; pinned first; the
  selected tab `aria-selected="true"`. ↑ ↓ Home End move, Enter or a click selects the tab and closes the list,
  Escape closes it and focus goes back to the button. No match: "No tab matches “…”".

### 7b. Frame hooks (API 1.1)

A variant adds to the frame's own chrome, only while it is the chosen variant of its view
(`Dunton.router.letterFor(view) === variant`), whether or not it is on screen. Register at load, beside `Dunton.view`:

```js
Dunton.frameHook({ view: '62-library', variant: 'd', hook: 'menu', menu: 'tab',
  items: info => [{ label: 'Open beside', act: 'beside' }],     // menu items (§ 7), added at the end of that menu
  onPick: (item, info) => { /* info.tab = { id, title, url, site } */ } }); // return true keeps the menu open
Dunton.frameHook({ view: '62-library', variant: 'd', hook: 'address-end',
  render: info => `<button type="button" class="dk-iconbtn" aria-label="Bookmark to Library">…</button>`,
  onClick: (el, info) => {} });
```

| `hook` | Where | Fields |
| --- | --- | --- |
| `menu` | `menu`: `project` · `site` · `browser` · `tab` · `page` (right-click on the page) | `items(info)`, `onPick(item, info)` |
| `address-end` | inside the address box, after the URL (star, Keep, Reader mode) | `render(info)`, `onClick(el, info)` |
| `toolbar` | the toolbar, before the Project control (downloads, extensions). Not drawn in the Sidebar (§ 5b) | `render`, `onClick` |
| `side-entry` | the top of the side list (Vertical tabs, Sidebar) | `render`, `onClick` |
| `lease-bar` | replaces the frame's access band while a Run has access | `render(lease)`, `onClick` |

`info` = `{ space, profile, project, site, tab, frame, ai, data, go, toast, announce, settings }` (`settings` = `get`, `explain`, `values`, `labelOf`, `confirmOf`, `set`, `reset`, `undo`, as on `ctx`) (`info.toast(text, { undo, action })` shows a receipt in place). To act on the picked tab in your
own view, keep `info.tab.id` and route there with `info.go('15-splits', { state: 'split' })` (hooks have no `ctx`).

**Palette commands.** `Dunton.command({ id, label, need: ['the person’s words', …], run: ctx => ctx.go('23-route-announce', { state: 'recall' }) })`
at load, beside `Dunton.view`. The palette lists it and Settings search's Backstop finds it by every `need` phrase. Ids are
unique; name a command for what it does ("See what Runs can use"); `aiFeature: 'runs'` hides it while that feature is off.
`project: true` lists it only in a space in a Project (a Project row: "Keep in Project", "Knowledge"); `project: false` only in a space
with no Project (the core's "Make this a Project…"). Leave it out for a command that belongs everywhere. Hook HTML is frame chrome: it is measured with the frame, so keep it to one control.

- **Build 8 · helpers.** A `menu: 'site'` hook with `helper: true` puts its items under "Helpers on this site" at the
  end of the site menu, one switch each (existing arrow counts hold).

## 8. Settings

`ctx.settings.set` is the only way to change a setting.

**Owned rows and `notOffered`.** Every variant of a row's owner view (`settings.js` `owners`) offers the row in place,
unless it lists the row in `notOffered` with a reason of a few words: the variant has nothing the row would change
(a Home variant that keeps no pictures and `home.pictures`). The view still owns the row: at least one of its
variants must offer it, or `reach.cjs` reports a gap. Ruling on REQUESTS R-30 and R-03a-1, 2026-10-28.

| Method | Returns |
| --- | --- |
| `get(id, { site, where })` | the effective value; `where: { space, profile, project }` reads it for another place, as `set(id, v, { where })` writes it (UX build 6) |
| `explain(id, { scope, site })` | `{ stored, inherited, value, effective, from, source, label, text }` |
| `values(id)` | `[{ value, label }]`: the row's options. Never hard-code them |
| `labelOf(id, value)` | the label for one value |
| `confirmOf(id)` | `{ value, sheet, yes }` or `null`: a value the operating system must allow first. Show `contentRegion('system-sheet', { sheet })` and `set` only on its `yes` choice |
| `search(words)` | `[{ id, label, of, scope, scopes, onInSettingsOnly }]`: rows whose need phrases match, like Settings search. `of` names the row a scoped copy belongs to (`frame.profile` → `frame`); `onInSettingsOnly`: AI that is turned on only in Settings; `exact`: the words are one of the row's need phrases |
| `set(id, value, { scope, site, toast, silent, where })` | the previous stored value. `where` writes for another place (`{ space, profile, project }`). Throws on an unknown scope, value or a missing `site` |
| `reset(id, { scope, site })` | removes the stored value at that scope |
| `on(id, fn)` | calls `fn(event)` when the stored value changes at any scope, and when a context change moves the effective value. Ends with your signal |

- `explain` without a scope describes what the person gets now: `value` = `effective`, `from` = the scope it came from.
- `explain` with a scope describes an editor for that scope: `stored` is what that scope holds (`undefined` if none),
  `inherited` is what it would get without it, `value` = `stored ?? inherited`.
- `source` is a short phrase: `All Profiles` (`Dunton.SCOPE_LABEL.browser`; the AI masters and Profile colour take it too), `Studio only`, `This space only`, `This Project only`, `figma.com only`,
  `Same as Studio`, `Same as default`, `Not chosen yet`. `text` is `"<label> · <source>"`.
- **Where `source` goes.** Every in-place control for a setting shows `explain(...).source` (or `text`) in the same
  menu heading, row or footer line as the control. Reach scores InPlace 1 only when the control's container shows the
  exact `source` string; otherwise 0.75.
- **Site rows** (`target: 'site'` in `settings.js`: `site.blocking`, `site.permissions`, `routes`) are stored per site.
  Pass `{ site: 'figma.com' }` to `get`, `explain`, `set` and `reset`, and in the moment's `expect`.
- `toast: 'Vertical tabs for Studio'` shows the toast with Undo. Undo restores every scope and returns focus.
- **Where AI may be turned on** (`ai.answers`, `ai.acts`, `ai.feature.*`; ADR-0034 §12): Settings, and the first-run
  Shape question "Projects and AI" in views `00-first-run` and `08-shape`, inside the element `ctx.aiTurnOnPlace('shape-question')`
  returns. The list is `Dunton.AI_TURN_ON_PLACES`. Any other view asking for the place gets a refusal notice; a moment
  that turns AI on elsewhere is refused; `gone.cjs` fails on a visible turn-on control anywhere else.

- **Build 8 · `siteLevel: true`.** The row also keeps a value per site. `get` / `explain` / `set` take `{ site }`; the
  order is site › space › Profile and the most specific wins; `set(id, v, { scope: 'site', site })` is allowed. The
  Settings page edits only the row's `scopes`; the in-page doors set the site (`reading.offer`, `glance.hold`).

## 9. Layout rules

- Scope all CSS under `[data-view="<id>"][data-variant="<letter>"]`. Use `kit/dunton.css` tokens and `dk-*` components
  (`kit/components.js`, global `DuntonKit`: `icon`, `tab`, `menu`, `menuBehave`, `settingRow`, `toast`, `receipt`, `lease`,
  `plate`, `mark`, `kbd`, `esc`, `space`, `profileOf`).
- Your slot is a size container named `dn-slot`. Use `@container dn-slot (max-width: 640px) { … }`, not media queries:
  the same window width leaves a different page width in each frame layout.
- Fit 960 × 700. Your controls must not be cut off by a box that does not scroll, and the document never scrolls.
  Scroll inside your own box (`overflow: auto`) when content is long. `verify.cjs` checks this in every frame.
- `.dk-on-page` centres a box on the page from the `overlay` slot (48 px below the page top, page width − 48 px at most).
- Text at least 13 px for body and primary labels; 12 px for metadata tagged `data-text="meta"` and `<kbd>` hints.
- Words: the names in `kit/vocabulary.json`, never its banned words. A banned word is allowed only where an exception
  in that file names it: "AI" in the AI switches' own rows (`ai.answers`, `ai.acts`, `ai.project`) and in the shape
  name "Projects and AI" (`data-shape="projects-and-ai"` inside the Shape question place). Features say what they do.
- Off means gone: with a feature or its master off, nothing names or shows it, and nothing offers to turn it on outside
  Settings. Check `ctx.ai.on('<feature>')`, not only the master (`gone.cjs` switches each feature off on its own).
- Read data from `ctx.data` only. Need more? Request it.

## 10. Tags the measures read

| Tag | Put it on |
| --- | --- |
| `data-heft="content"` | the person's own titles, names, URLs. Counted at a quarter, only when the string is in `DuntonData` |
| `data-heft="content"` on a frame tab title | a tab title is the person's own content and counts at a quarter, when the text is a `DuntonData` string. All four frame layouts draw tabs through `DuntonKit.tab`; the replicas tag theirs the same way, so the rest rule compares like with like. A view's own tab name (Settings, a sitemap title) is not in `DuntonData` and counts in full |
| `data-heft="picture"` | your own thumbnail or drawing: one box for nesting, and small text inside is not checked. Its words and colours count (Heft v3: only proven content is skipped). A picture of a page goes in `contentRegion('page-picture', …)`. A picture that holds a control is a violation |
| `data-choice-set` | the container of one decision's options. Heft also infers sets (lists, menus, tab lists, trees); the larger count wins. A `role=tree` is one set of all its visible `treeitem`s |
| `data-indicator="persistent \| task-active \| transient"` | dots, counts and badges. All three count |
| `data-text="meta"` | metadata text (timestamps, counts, hints) allowed at 12 px |
| `data-ai-feature="<id>"` | anything that exists only with that feature on: `threads`, `lens`, `sweep`, `provider`, `runs`, `scheduled`, `outside` |
| `data-setting="<id>"` | an in-place control that changes a setting row |
| `data-setting-entry="<id>"` | a line that leads to a setting (for example the New View footer) |

**Content regions.** The person's content inside your view is not Dunton UI, like a tab's page. Ask the core for it:

| `ctx.contentRegion(kind, spec)` | The core fills it with | Use for |
| --- | --- | --- |
| `'web-page', { tabId }` or `{ site, title, url }` | that page, as a tab would show it | a Glance's page |
| `'article', { tabId }` or `{ site, title, url }` | that page's own headings and paragraphs, re-rendered | reading mode |
| `'run-output', { blocks: [strings] }` | one paragraph per string; each must be a `DuntonData` string (others are left out with a notice) | a Run's result text |
| `'page-picture', { tabId }` or `{ site, title, url }` | that page at 1280 × 800, inert, scaled to the region's width (16:10 unless you set its size) | a thumbnail of a page (a switcher stage, a Home snapshot). Your caption around it is measured |

- The measures skip a region only while its HTML is exactly what the core issued. A region you made yourself, or
  changed after it was issued, is a violation. Style it from outside (size, scroll, type); never write inside it.
- The region is a hole in your territory: a Glance box owns its bar and edges, not the page in it.
- Everything around it stays measured: the Glance bar and note lines, reading-mode controls, the Run page chrome.
- Names inside your own UI (file names in a Files tree, Project names in a list) are not regions: tag them
  `data-heft="content"`.

**Exemptions are core-only.** The measures skip an element only when the DOM proves the core made it. Anything else
is measured, and a misplaced exemption is a violation that fails the run:

- a content region (above), while unchanged;

- `[data-site]` (a fake web page): only the frame's own page, a direct child of the `page` surface with no view in it,
  or inside a `data-heft="picture"`;
- `.dn-fav`: a favicon, at most 20 × 20 and 2 characters;
- `.dn-traffic`: the window buttons in the frame chrome, at most 90 × 20;
- `[data-scrim]`: only the frame's dialog scrim;
- `data-heft="identity"`: only the core Profile mark (`svg.dk-mark`, at most 40 × 40);
- `data-heft="transient"`: only inside the frame's toast;
- review tools (`.dn-review`, `.dn-meter`): only outside the simulated window.

UI outside the simulated window is a violation.

## 11. The frame at rest: the rest rule

With one ordinary tab, like the replicas, Dunton's window at rest may be at most its layout's replica Heft + 5, at the
same width (1440 or 960), in both configs. Replicas: Tab strip → Chrome, Vertical tabs → Edge with vertical tabs,
One row → Safari 26.4 Compact, Sidebar → Arc. `measure.cjs --rest` checks it; `--calib` re-measures the replicas.

## 12. Heft budgets (synthesis §2a; `docs/product/16-heft-and-reach.md`)

| Surface | Green | Amber | Red |
| --- | --- | --- | --- |
| Frame at rest | ≤ 12 | ≤ 20 | > 20 |
| Page | ≤ 25 | ≤ 40 | > 40 |
| Overlay | ≤ 20 | ≤ 30 | > 30 |
| Dialog | ≤ 22 | ≤ 32 | > 32 |
| Side panel | ≤ 22 | ≤ 35 | > 35 |
| Band | ≤ 20 | ≤ 30 | > 30 |
| Window with a task surface open | ≤ 32 | ≤ 45 | > 45 |

A window with a live grant is a window with a task, not a window at rest: the access bar is a `band` surface (`.fr-lease`), and
the window is scored against the window-with-task row (founder, 2026-10-30). The rest rule applies only when no grant is live.

**A grant holds "Read and fill" or "Also send", default "Read and fill"** (founder, 2026-10-31; read `Dunton.RUN_ACCESS_DEFAULT`, never write the id). Put the picker in the grant; the frame handles the click and the arrow keys, and `update()` runs with the new `ctx.runAccess`:

```js
ctx.root.querySelector('.my-grant').innerHTML = `<h2>Let this Run use your tabs</h2>${DuntonKit.accessPicker(ctx.runAccess)}<button class="dk-btn" data-act="allow">Allow</button>`;
update() { const g = ctx.data.accessExamples[ctx.runAccess === 'read-only' ? 'readOnly' : 'withSending']; draw(g); }
```

Where the grant sits: a page step when the person starts a Run, because nothing is interrupted (17d). A dialog when a working Run asks for a tab, because it interrupts (51). Both hold the same picker.

**A person can always stop a send, from any tab** (synthesis §2.1). A live grant belongs to the frame, not to the page on screen:
- Moving to another tab keeps the view that holds the grant mounted. A page view stays under a cover showing the tab's page, and its own tab brings it back. The bar, the view's clock, its keys and its side panel stay.
- Leaving for another view (Home, Settings, ⌘K) keeps the bar, End access and the hatch; the view's clock ends with it. A link or a Run view starts clean.
- During a hold, set `leaseStop` so the stop sits in the bar. A stop only in a side panel or on the page does not meet this rule.
- `verify.cjs` moves away during every state with a live grant and fails if the bar, its buttons or the tab's mark change.

- Configs: default (Tab strip, Minimal, AI off, New tabs show Home) and heaviest (Standard, Answers + Agent Runs, Vertical tabs).
- **Blocks** (`measure.cjs` exits 1): red on any surface or the window at the quiet or task state; nesting depth ≥ 3;
  text under the limits (§ 9); any violation (§ 10); the rest rule (§ 11).
- Every checkpoint is measured: state × declared frame × 1440/960 × Cream/Ink/Paper × comfortable/compact ×
  default/heaviest (states that need AI: heaviest only). `measure.cjs --verify` fails when one has no row for the
  current files.

## 13. Reach paths: `<file>.paths.js`

One call per variant. Each setting id maps to its moments of need:

```js
Dunton.paths('22-external-link', 'd', {
  'links.external': [{
    id: 'slack-link', state: 'rest', frame: 'any', primaryMoment: true,
    doing: 'Links from Slack keep opening in Personal',   // the person's words
    surface: 'band', entry: 'the chip under the address',
    path: [{ click: 'role=button[name="Open links like this in Studio"]' }],
    keys: ['F6', { tabTo: 'role=button[name="Open links like this in Studio"]' }, 'Enter'],
    expect: { value: 'studio', scope: 'browser' },        // site rows add site: 'figma.com'
    undo: [{ click: 'role=button[name="Undo"]' }],
    // optional: config: 'heaviest'
  }],
});
```

- `primaryMoment: true` marks the one moment per row that carries the row's target (80; others 60).
- `surface`: the slot the control is in (§ 5). Old names `where` and `primary` are refused.
- Steps: `{ click: sel, button }`, `{ hover: sel }`, `{ key: 'Control+Comma' }`, `{ type: 'words' }`.
- Selectors are `role=<role>[name="<accessible name>"]` or `text=<words>`. Class or id selectors are refused.
- `layout: 'any'` replays in all four layouts; otherwise only the named one. Both widths are replayed.
- `keys`: strings are key presses. `{ tabTo: sel }` presses Tab until the target has focus (8 stops at most).
  Use an object per layout (`{ strip: [...], default: [...] }`) only when the layouts truly differ.
- `reach.cjs` fails when:
  - a row you list in `settings` has no moment, a moment names a row you do not list, or a row's owner view has no
    moment at all (once that view is built);
  - a target is hidden or covered when it is clicked;
  - the complete settings store differs from before in more than the one expected key (row, scope, site), or any other
    row's effective value moved;
  - Undo does not restore the complete store within 400 ms, or focus is lost;
  - keys alone do not reach the same result;
  - Settings search or the palette does not find the row from every need phrase, or the Settings fallback fails.
- A moment with no passing Cold find scores at most 59 (pending). Felt review rules: `docs/product/16-heft-and-reach.md`.

## 14. Hash (the link)

`#/<view>/<letter>?<params>`. Unknown values are dropped with a notice.

| Param | Values | Means |
| --- | --- | --- |
| `state` | a state id | the variant's state |
| `frame`, `frameProfile`, `frameSpace` | `strip` · `vtabs` · `onerow` · `sidebar` | the layout, set everywhere / for this Profile / for this space |
| `newTabs` | `home` · `palette` | what ⌘T opens |
| `ai` | `off` · `answers` · `acts` · `answers,acts` | the AI masters |
| `textSize` | a `text.size` value | text size |
| `profileColour` | `off` | Profile colour off |
| `theme`, `density`, `greyscale` | `cream`/`ink`/`paper`, `compact`, `on` | review axes |
| `width` | `1440` · `1280` · `1024` · `960` | the simulated window width |
| `tabSet` | `day1` · `month3` · `one` | the fixture tabs (one = one tab per space, like the replicas) |
| `space` | a space id | the current space (a switch inside the prototype writes it back) |
| `variants` | `everyday.d,07-command.d` | which letter each cluster or view shows |
| `frameLook` | a frame look id | § 15 |
| `runAccess` | `read-only` (default) · `may-send` | what a Run may do from the start; the review panel's More section switches it |
| `tour` | a tour id | starts a tour |
| `screenshot` | `on` | hides review tools for captures |
| `config` | `heaviest` | the heaviest config: both AI masters on, Vertical tabs, in the default space (in a Project) |
| `input` | text | the words typed with this move (`ctx.go(view, { state, input })`); dropped by any move that does not name it. Read it as `ctx.input` |

Also `#/settings?search=&setting=` and `#/catalog?search=`.

Public helpers (`core/dunton.js`) for code outside a view's ctx: `Dunton.input()` → the link's `input` or `null`;
`Dunton.inPlay(view, letter)` → `true` when the router would show that letter of that view (the test a frame hook or
a shared hook such as `OpusCommand.firstRow` uses to act only while its own letter is in play). Views never read
`Dunton.router` themselves (verify.cjs: private core).

## 15. Review panel, frame looks, tours

- **Review panel** (`core/review-panel.js`, outside the window). `⌃\` or its handle opens it.
  Keys while it has focus: `[` `]` variant, `,` `.` state, `1`–`4` frame, `T` theme, `G` greyscale, `D` density, `W` width.
  Its numbers come from `ledger/latest.js`; the live meter runs the same `heft-core.js`. Product views never draw review controls.
- **Frame looks.** Round-1 identity looks (02-E plate, 02-D livery) register with
  `Dunton.frameLook({ id, variant, name, layouts, decorate(win, info) })`. CSS goes under `.dn-window[data-frame-look="<id>"]`.
- **Tours.** `tours/<slug>.js` registers `Dunton.tour({ id, title, persona, steps })`. A step is one of
  `{ go, state, variant, narration, seconds }`, `{ press }`, `{ click }` or `{ mustSee }` (a check, not a place to stay).
  Typical Heft is the seconds-weighted mean window Heft. Old `say`, `dwell`, `expect` are refused.

## Internal pages (API 1.2, UX build 2 · P3)

Every page Dunton draws itself (Home, Settings, History, Downloads, Extensions, Knowledge, Access, Record, Profiles)
uses one grid from `core/pages.css` (`review/ux2/SYNTHESIS.md` T6). Settings is the reference (`core/settings-page.js`).

```html
<div class="dn-page">
  <nav class="dn-page-rail" aria-label="Sections"><button type="button" aria-current="true">General</button>…</nav>  <!-- optional -->
  <div class="dn-page-body">
    <header class="dn-page-title">${icon('clock', 20)}<h1>History</h1><button type="button" class="dk-btn dn-page-scope">Studio ⌄</button><label class="dk-address dn-page-search">…</label></header>
    <p class="dn-page-status">One sentence that is true right now.</p>
    <section class="dn-page-section" aria-labelledby="h-today"><h2 id="h-today">Today</h2>…</section>
  </div>
</div>
```

- **One left edge.** The body is a 760 px column centred in the slot, at the same x on every page; a rail sits in the
  left gutter and never moves the body. The rail hides below 1,100 px of slot width (`@container dn-slot`).
- **One title row.** Glyph (one per page kind: home, cog, clock, arrow-down, star, puzzle; book = Knowledge, shield =
  Access, branch = Where links open, play = Run, list = Record) · `h1` · scope menu (optional, a quiet `dk-btn` that
  opens `ctx.openMenu`) · search at the right (optional). Nothing else in the row. The `h1` is the tab title (§ 2 `tabFromHeading`).
- **One status line.** `.dn-page-status`: one sentence, 13 px meta. Nothing to say → omit the element.
- **Sections split by space.** 24 px between sections, 8 px under a heading, 16 px between groups (`.dn-page-group`).
  No `<hr>`, no border rules anywhere on the page; `.dn-page` already removes the kit row's rule. Section actions go in
  `.dn-page-actions` under the rows.
- **Chrome actions are quiet buttons** (`dk-btn`); pink only on the one primary (`dk-primary`). Underlines only inside
  page content, never on chrome actions. A decision row shows one primary; the rest live in a "···" menu.
- **Your CSS.** Scope it under your `[data-view][data-variant]` (§ 9) and style only your own elements; the template's
  classes are styled in `core/pages.css` alone. Need a template change? File it in `core/REQUESTS.md` (`R-ux2-<package>-<n>`).

## 16. Commands and requests

Run from the repo root with `NODE_PATH=/Users/afurculita/Developer/workspace/node_modules`, each under `timeout 600`:

1. `node .work/browser-redesign/one/verify.cjs --views <ids>`: errors, overflow, cut-off controls, refusals, old names,
   then `measure.cjs --verify`. Add `--no-heft` while building, `--quick` for Cream only.
2. `node scripts/ux/measure.cjs --views <ids>`: Heft rows for every checkpoint. Exit 1 on any block.
   Every script (verify, measure, reach, gone) takes one variant as `--views 17-workbench/c` or a list as
   `--variants 03-home.e,03-home.f`; the ledger keeps the other letters' rows. `measure.cjs --looks [ids]` measures the
   frame looks (rows `02-frame/look:<id>`); `--dry` prints what a run would measure.
3. `node scripts/ux/reach.cjs --views <ids>`, then `node scripts/ux/gone.cjs --views <ids>`.
4. `node scripts/ux/ledger.cjs felt <view/letter> <state> <reviewer> <1-5> "<up to three things to delete>"` and
   `ledger.cjs cold <setting> <moment> <view/letter> <reviewer> pass|fail "<note>"`. Authors cannot review their own work.
5. `node scripts/ux/ledger.cjs status`: each variant is blocked, needs review, or accepted. Exit 1 if any is blocked.

Requests: append to `core/REQUESTS.md`, newest last, one block each:

```text
- **Build 8 · palette** `fable-bb:library` "Library" → `ctx.go('62-library', { state: 'placement' })`. 62-library/d
  sets `summonState: 'placement'`; the frame's doors summon it with no state.

## R-<lane>-<n> · <who> · <date> · open
Need: <what, in one line>  Why: <the view and state that needs it>  Proposed: <API or data shape>
```

`<lane>` is the view number plus the first letter of your lane (`15a` = 15-splits a/b/c, `15d` = 15-splits d/e/f);
`<n>` counts your own blocks from 1. Example: `R-15a-1`. Lanes never share a number, so two ports can file at once.
Plain `R-<n>` numbers are the integrator's own and the blocks filed before 2026-10-28 wave 1.5.

The integrator answers under the block with `→ done <file>`, `→ refused: <why>` or `→ changed: <what instead>`.
If a request blocks you, build the rest and say so in your NOTES file.
