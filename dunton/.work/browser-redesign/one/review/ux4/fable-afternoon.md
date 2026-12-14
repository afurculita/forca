# Fable · a first afternoon in Dunton (blind, Recommended preset, Sidebar layout, 1440 and 1024)

Walked: browse figma.com, open the space menu, switch to Sync engine, ⌘K (empty, "vertical tabs", "sync", "history",
"project"), Browser menu, Library, Settings (turned "Profile colour on the frame" off), Show Projects, the Project
switcher, the Project drawer, Home, a link arriving from Calendar, the site-settings menu, a tab's right-click menu.

## 1. Verdict

**Almost.** The frame at rest is calmer than Arc and quieter than Chrome, space switching is instant and honest, and
every change hands me an Undo. It does not ship yet because the thing the browser is *for* (the Project) is hidden
behind a menu caption that reads "Just a browser", and because ⌘K and the arriving-link Glance still talk like the
settings engine ("Browser frame: Sidebar only", "no rule for calendar.google.com").

## 2. Felt score (1 calm – 5 bloated)

| Surface | Score | Why |
| --- | --- | --- |
| Sidebar at rest | **1** | Address, one space pill, New tab, six tabs, Library. Nothing blinks. Same at 1024. |
| ⌘K | **2** | One list, five tabs, a footer. But it is the address dropdown wearing a ⌘K hat; no title, no scope. |
| Settings | **3** | 7 sections on one scroll, each row carries a value line *and* a scope chip ("Only in Studio"). Readable but dense. |
| Home | **2** | A 760 px screenshot of the page I just left plus one line. Calm, but it is a poster, not a home. |

## 3. The 10 worst problems left (ranked)

1. **Projects are off and the door is mislabelled.** Browser menu, bottom: caption `Just a browser`, item `Show Projects`.
   An Arc designer reads "Just a browser" as a mode name, not as "you are missing Projects". Until she finds it the
   Project button, the drawer and the Project Home do not exist. Fix: Home (the first new tab) shows one line
   "This space belongs to Onboarding redesign · Show Projects"; rename the caption to "Projects · hidden".
2. **⌘K settings results state the current value, not the action.** Type "vertical tabs" → `Browser frame: Sidebar only
   Settings ↵` and `Browser frame for this Profile: Sidebar only`. I asked for vertical tabs and get told I have a sidebar;
   Enter opens the Settings page and only highlights the row. Fix: one row `Switch to Vertical tabs` that applies on Enter
   (with the Undo toast), scope rows only when they differ.
3. **A site section appears in Settings after ⌘K.** After that Enter, the rail reads General · Appearance · Profiles and
   spaces · Answers and Runs · Links and search · **figma.com** · Browsing · Glance. A domain sitting between two nouns, with
   no word saying it is "this site". It was not there when I opened Settings from the menu. Fix: label it `This site · figma.com`,
   put it last, show it on both routes or neither.
4. **The arriving-link Glance says the same thing three times.** Header: `Close · calendar.google.com · Halden vendor
   decision call… · Studio · General · Open as tab`; a popover over it: `From Calendar · Studio · General · no rule for
   calendar.google.com · Change`; an aria line: "because calendar.google.com has no rule". "No rule" is engine talk, and the
   popover covers the Glance's own title bar. Also it opened in `Studio · General` while I was in KYC flow and nothing says
   why General. Fix: one line under the header, `Opened here from Calendar · Change`, nothing overlapping; drop "no rule".
5. **The "Change" menu under that Glance is a settings page in a menu.** 10 items, 4 groups: `Always use the space I pick
   for calendar.google.com` (a checkbox that names no space), `Open in another space…`, a radio group captioned
   `Links from other apps open in · General of your last Profile`, a second radio group `Open as · A Glance / A tab`, then
   `Where links open…`. Fix: three items: `Move to another space…`, `Always open calendar.google.com here`, `Where links open…`.
6. **The Spaces popover repeats a name as its own subtitle.** `General` / `General · 4 tabs`, while its siblings read
   `KYC flow / this window`, `Sync engine / 4 tabs`. With Projects on it becomes `General / General · 4 tabs` next to
   `KYC flow / Onboarding redesign · this window`. Fix: subtitle = Project name when there is one, else tab count; never the name.
7. **Browser menu has a caption that looks like a dead item and a word nobody knows.** `Browser text · Standard` with only
   `Bigger browser text` under it (no smaller, no reset), and `Frame…`. An Arc user does not know that "Frame" means
   tabs-and-sidebar layout. Fix: `Text size  −  Standard  +` as one row; rename `Frame…` to `Tabs and sidebar…`.
8. **Home is one giant picture.** `Home` page: a full-width screenshot of the page I left, then `You left at 13:20 on
   Onboarding v3 · Flows. Resume ↵`. The `…` button floating on the picture has no visible name (aria says "Pictures of your
   pages"). With Projects on, the same picture pushes "Other Projects" below the fold at 1440. Fix: thumbnail at a third of
   the width beside the sentence; label the `…` ("Pictures"); keep the Project list above the fold.
9. **Tab titles cut mid-word at every width.** Sidebar: `Halden KYC requirements v2.p…`, `HAL-212 Step-up auth with pa…`
   at 1440; at 1024 `Document verification · O…`. The default sidebar is 240 px and the ellipsis lands inside words.
   Fix: ellipsize at the last word boundary, and drop the ` · site` suffix first (`Document verification`).
10. **Settings rows disagree about what a control is.** `Default browser · Dunton / Safari` is a pill toggle, but choosing
    Safari inside Dunton is a macOS dialog, not a preference. `Pictures on Home · Kept on this Mac / Off` does not say what
    the picture is. Scope chips (`Only in Studio`, `All Profiles`) sit under some rows and not others with no pattern I
    could read. Fix: Default browser becomes one button `Make Dunton the default`; rename to `Page pictures on Home ·
    Keep on this Mac / Don't keep`; show the scope chip only when the value differs from the browser-wide one.

Smaller things seen once: the address placeholder clips to `Search or type an addres` when the field is focused at 1440;
the Switch Project dialog lists the current Project as `Open Onboarding redesign` with a checkmark (it is already open)
and its shortcuts run ^1, ^2, ⌥Tab, ^4 with no ^3; the space pill `Studio · KYC flow` has no chevron so nothing says it
opens a menu; the Settings search box shows a focus ring on load at 1440 but not at 1024.

## 4. Three things better than Arc

1. **Spaces and Profiles in one card.** Click `Studio · KYC flow` and the popover shows Profiles on the left (Studio,
   Personal, Halden · managed), spaces on the right with tab counts, and `All share Studio's saved logins, extensions and
   history.` Arc makes you learn that profiles exist; Dunton shows the boundary where you switch.
2. **Every change is reversible on the spot.** `Projects are shown · Undo`, `Profile colour on the frame: Off · Undo`.
   The switch flipped, the sidebar lost its pink, and the way back was one click. Arc's settings have no Undo.
3. **An arriving link lands as a Glance that says where it came from and offers `Open as tab`,** and the Project drawer
   is one card with one decision (`Pick a document-check vendor: Persona or Onfido · Needed by Friday · Decide · Evidence`),
   not a panel of widgets. Arc's Little Arc and Arc's sidebar folders never tell you what needs you.
