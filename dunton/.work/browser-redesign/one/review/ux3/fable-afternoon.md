# Fable · a first afternoon in Dunton (blind, Recommended preset, Sidebar layout, 1440 and 1024)

Reviewer: Fable 5.1, blind. Drove `index.html` headless with `#/02-frame?frame=sidebar` (Recommended letters are the
default), then `New tab`, `Browser menu`, `Library`, the spaces button, ⌘K, ⌘T, Settings, `Show Projects`, the Project name,
`#/22-external-link` (a link from Calendar), at 1440 and 1024. Shots and aria trees in the scratch folder `ux3/fable-afternoon/`.

## 1. Verdict

**Almost.** The frame at rest is calmer than Arc and Settings reads like a person wrote it, but a designer from Arc meets
three containers on day one (Profile, space, Project) that share names, a ⌘K that is an address box, and a "Project"
she cannot open. Fix the ten below and it ships beside Arc; today it ships beside Safari only with Projects hidden.

## 2. Felt score (1 calm – 5 bloated)

| Surface | Score | Why |
| --- | --- | --- |
| Sidebar at rest | 2 | One header line "Studio · Halden", New tab, six tabs, Library. Nothing blinks. 1024 holds. |
| ⌘K | 3 | A floating box 150 px right of the address field, five "Open tab" rows, "Search with Google · Change". |
| Settings | 3 | One long page, plain words, but scope pills ("Only in Studio") on half the rows and a "figma.com" section. |
| Home | 2 | Near-empty, yet the top half is a screenshot of the tab I just left. |

## 3. The 10 worst problems left, ranked

1. **The Project cannot be opened.** Where: sidebar with Projects shown, row "Onboarding redesign". Click → dialog
   "Go to a Project…", first row "Async runtime evaluation · Last opened 25 min ago · Studio ⌥Tab"; Enter jumps to a
   GitHub tab in another space. Nothing ever shows what a Project holds. Hurts: the one new idea has no page.
   Fix: clicking the name opens the Project (its spaces, tabs, notes); move the switcher to a chevron and ⌥Tab.
2. **Three containers, one name.** Where: spaces panel. Profile "Halden (client)" and space "Halden · this window";
   header "Studio · Halden"; Project rows read "Bank review Onboarding redesign · Needs a decision · Studio ⌃2" with the
   space bold and the Project grey. Hurts: I never know which level I am switching. Fix: fixtures never reuse a Profile
   name for a space; Project rows put the Project name first and bold, "space · Profile" as one grey line.
3. **⌘K is not a palette.** Where: ⌘K on figma.com. Empty state = the other five tabs, each "Open tab"; typing
   "settings" gives only "Search Google for “settings”". Hurts: Arc users press ⌘K for actions. Fix: list commands
   (Settings, New space, Hide sidebar, Switch Project) under the tabs; the setting match ("vertical tabs" → "Browser
   frame: Sidebar only · Settings ↵") already works, so extend that path.
4. **⌘K floats away from its field.** Where: 1440 and 1024. The list sits over the page, not under "Search or type an
   address"; the field shows the typed words 150 px to the left. Hurts: two things to look at. Fix: anchor the list to
   the field's bottom edge, same width as the sidebar plus 200 px.
5. **Picking a space leaves the panel open.** Where: spaces button → "Sync engine". Tabs and page switch, but "Spaces
   and Profiles" stays over the page 1.2 s later. Hurts: the page I switched to is hidden. Fix: close on pick; ⌥-click
   keeps it open.
6. **Clicking a Profile switches nothing.** Where: same panel, "Personal". Only the right column changes to "Spaces in
   Personal"; "Studio" stays highlighted in the sidebar. Hurts: feels like a dead click. Fix: caption the left column
   "Profiles — pick one to see its spaces", or make the click go to that Profile's last space.
7. **A switch narrows its own scope.** Where: Settings › "Profile colour on the frame · On". One click → "Off · Only
   in Studio"; also "Save downloads to · Downloads · Only in Studio", "How much Dunton shows · Only in Studio", and the
   scope menu offers only "Only in Studio / Only in this Project, none open" — no "Everywhere". Hurts: I turned
   colour off for me, not for Studio. Fix: default scope Everywhere, show the pill before the flip, put "Everywhere" first.
8. **Two menus sell the same items.** Where: "…" Browser menu and bottom "Library" both hold History, Downloads,
   Bookmarks, Extensions, Settings. Hurts: which one is mine? Fix: Library = things kept (Bookmarks, Downloads, History,
   Closed Glances); Browser menu = window actions and Settings only.
9. **Menu words from the spec, not the user.** Where: Browser menu "Frame…", "Just a browser / Show Projects"; Frame
   menu "Sidebar only · From Everywhere"; Library "Closed Glances"; "Browser text · Standard / Bigger browser text".
   Hurts: each needs a second read. Fix: "Layout…", "Projects: hidden / Show Projects", drop "From Everywhere",
   "Reopen a Glance", "Text size › Larger".
10. **Home is a picture of the tab I just left.** Where: ⌘T. "You left at 13:20 on Onboarding v3 · Flows. Resume ↵" with
    a full-width screenshot of a tab still open one row above; below it only "New tabs show Home. Show the palette
    instead". Hurts: the only thing on Home is the least useful one. Fix: Home shows the space's pinned sites and
    recently closed tabs; the Resume card only after a restart or when that tab was closed.

Also seen, below the cut: the link from Calendar opens as a Glance about 730 × 600 at 1440 with a 20 px strip holding
"Close · calendar.google.com · Halden vendor decision call… · Studio · General · Open as tab" and a popover "From
Calendar · Studio · General · no rule for calendar.google.com · Change" — give it 60 % of the page and one plain toast.
Settings grows a "figma.com" section named after the last page, which vanishes when opened from elsewhere.

## 4. Three things better than Arc

1. **Settings you can read.** Every row says its value under its name ("New tabs show · Home", "Default browser ·
   Safari"), and ⌘K finds a setting by what you mean ("vertical tabs" → "Browser frame: Sidebar only"). Arc hides these.
2. **Every change has Undo.** "Projects are shown · Undo", "Profile colour on the frame: Off · Undo", "New tabs open
   the palette over your page · Undo". Arc changes silently.
3. **Containers explain themselves.** The panel says "Studio · 6 saved logins · 4 extensions", "Halden · managed", and
   "All share Studio's saved logins, extensions and history"; a link from another app says "Opened this link as a tab
   in Studio · General. Links from other apps still open as a Glance · Always as a tab". Arc never says where you are.
