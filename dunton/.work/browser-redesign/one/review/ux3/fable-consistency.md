# Blind consistency review (Fable, Sidebar layout, 1440 + 1024)

Sampled: all 46 picks at 1440 (92 shots), 24 picks at 1024 (48 shots). Judged from screenshots only.

## 1. Verdict

**Almost.** The frame, sidebar, popovers and Glance are clearly one product. Internal pages and button rows drift: three heading styles, two button orders, two secondary-button styles, two "selected" styles, two toast positions.

## 2. Inconsistencies by surface type

### Internal page headings
- `08-shape` vs `05-extensions` / `60-history` / `41-profile-groups`: Shape has no icon before the title; every other page puts a small icon before it. Icon version is right.
- `42-profile-import` and `00-first-run` vs `03-home` / `14-restore.ws` / `17d-run-review`: import and first-run use a bigger title, no icon, flush-left at the content edge; the others use the smaller icon title in a centred column. One style; the centred icon title is right.
- `61-downloads` vs `60-history`: Downloads adds a grey "Downloads" eyebrow label above the title and a coloured square before it, and puts the search box above the title row. History has no eyebrow, a line icon, and search on the title row. History is right.
- `24-route-rules` vs `52-lease-audit`: "Where links open" has no icon and no subtitle line; "Access you gave Runs" has both. Lease audit is right.
- `18-domains` vs `19-provider-binding.bound`: both are "Knowledge", but 18 has a "Design team" scope pill and a search box, 19 has neither. Fine as states, but the pill looks like a filter in one and a title suffix in the other.

### Button order and style in pages
- Primary last: `25-export-sync` (Cancel · Make the copy), `17d-run-review.grant` (Not now · Start run), `26-vault` (… · Compare both). Primary first: `43-isolation.clear-data` (Clear · Cancel), `16-knowledge.keep` (Keep page · Cancel), `19-provider-binding.consent` (Connect · Cancel). Primary last is right (matches the popovers and Glance banners).
- Secondary as plain text (`25`, `19`, `17d`) vs outlined pill (`43`, `16`). Plain text is the majority; pick it.
- Alignment: `00-first-run` and `42-profile-import` put the primary bottom-right; `14-restore.ws`, `25`, `17d`, `43` put the row bottom-left under the content. Left under content is the majority.
- Add actions: `41-profile-groups` "New Profile…" is an outlined pill; `24-route-rules` "Add a rule" and `40-space-binding` "Add a space on another Profile…" are bare text. Pill is right.

### Notices and bars (top of the page)
- `01-default-browser` (Make it = filled pill, Not now = text) vs `14-restore.launch` (all three actions are text/menus). Both are cream bars. Filled primary for a yes/no bar is right; the restore bar is fine as menus, but the two bars use different type sizes for the message.
- `50-run-context` / `52` / `53` Run bars are lilac with outlined "End access" — consistent among themselves. Good.

### Popovers
- Same message, two styles: `31-inline-glance.interactive` shows "Close anyway" as plain text; `33-glance-close.typed-input` shows it as an outlined pill. `32-glance-promotion.state-loss` uses an outlined pill. Pick the outlined pill (33/32).
- `04-browsing.permission` stacks "Don't allow" (outlined) over "Allow microphone" (filled) vertically; `62-library.save` puts "Remove" (text) and "Done" (filled) on one row; `61-downloads.progress` uses two text links stacked. Three popover footers. One row, text secondary + filled primary (62) is right.
- `21-route-conflict` is the only modal with a dark scrim; in `cross-profile` it is centred, in `explicit` it sits offset to the right over the page. Same dialog, two positions. Centred is right.
- Toast position: `23-route-announce.paused` bottom-centre; `35-glance-overflow` bottom-right. Bottom-centre is right (it does not collide with the Glance).

### Selected states
- Pink fill row: `07-command`, `10-switcher`, `12-create-profile`, `15-splits.make`, `63-bangs`. Pink outline ring: `34-glance-archive.populated`. Pink text only: `11-spaces.sheet` ("Halden · this window"). Fill is right.
- Chosen option card in `00-first-run` is a pink outline; in `08-shape` the same choice is a pink radio. Acceptable (card vs list), but the outline weight in 00 is heavier than the ring in 34.

### Form controls
- Checkboxes: `42-profile-import` and `14-restore.ws` are black filled; `43-isolation.clear-data` and `21-route-conflict` are default blue. Black is right.
- `08-shape` toggles and radios are pink; `43` checkboxes blue — same page family, two accent colours.

### Close buttons
- Glance: "× Close" with a label. Library panel (`62`), Threads/Knowledge rail (`06`, `16`), Run panel (`53`): bare "×" at top-right. `11-spaces.sheet` and `70-lens.rendered`: an empty pink ring with no glyph. Labelled "× Close" for Glance and bare × for rails is fine; the empty pink ring is wrong.

### Type scale
- Page titles: ~16 px (most pages) vs ~20 px (`00`, `42`). Popover titles are one size everywhere. Good.
- Body text inside `08-shape` and `17e-health` is one step smaller than in `52-lease-audit` and `14-restore.ws`.

## 3. Five most visible polish problems

1. `35-glance-overflow` toast: the two actions run together as "Change limitUndo" — no gap between them. Also the toast overlaps the Glance edge.
2. `70-lens.quiet` (1440 and 1024): the page under the Lens is drawn only ~150 px tall; the rest of the viewport is empty cream. Looks broken.
3. Empty pink rings: `70-lens.rendered` top-right and `11-spaces.sheet` top-right show a ring with no icon; `18-domains.result` "Use version 4" and `19-provider-binding.consent` "Connect" show a thick second ring around the filled button. Reads as a stray focus ring.
4. `21-route-conflict.explicit`: the modal sits off-centre, and the scrim darkens the page but not the sidebar, so the sidebar looks live while the page is blocked.
5. `61-downloads.complete`: eyebrow "Downloads" + coloured square + "All spaces ⌄" + a search box floating above the title make the header the busiest in the app for the simplest page.

## 4. Three things done very well

1. The Glance window is the same everywhere: "× Close", address, profile · space pills, "Open as tab", and the cream warning strip (`30`–`35`, `22`). It reads as one object no matter what is inside it.
2. The Profile picker popover (`12`, `13`, `40`) and the command palettes (`07`, `10`, `63`) share one shape, one pink selection row, one eyebrow line. Instantly recognisable.
3. The sidebar tints with the active Profile (pink Studio, green Personal, lilac Halden) and the Run bars go lilac; colour carries meaning without labels, and it holds at 1024.
