# One place to see everything you have — Opus

## Ranked recommendation

1. **One full page called Library (65% sure).** It shows what you kept or made in every Project, plus
   this Profile's bookmarks and downloads. It is one table with a Source column. It absorbs the Profile
   Library and the Downloads page. History and the Glance archive stay apart.
2. **Project things only, called Shelf (25%).** Bookmarks and downloads keep their own pages. The privacy
   story is cleanest, but there are three places to look.
3. **No new page (10%).** Add a "Recent things" strip to Home (03), plus ⌘K. Weak for browsing.

Why 1 wins: people ask "where is that PDF?" without knowing which Project holds it. Spotify's "Your
Library" taught the pattern.

## What lives here

> **Everything you kept or made, in every Project, plus this Profile's bookmarks and downloads. Not
> what you only looked at.**

The test: can you open it, and did a person choose to keep it?

| Kind | In? |
|---|---|
| Kept pages, notes, Threads, Project files | Yes |
| Made things (Artifacts, Reports, Decks; Run output **after you keep it**, `GLOSSARY.md:7`) | Yes |
| Bookmarks, downloads | Yes, as their own kinds, in Profile dress |
| Decisions, Memories, Instructions | No: these are statements, and they live in Knowledge (16) |
| Skills, Workshop apps | No: tools, not things (maybe a later "Tools" kind) |
| History | No: seen, not kept (60) |
| Glance archive | No: short-term recovery, "not a bookmark system" (`34:4-7`) |
| Proposals not yet accepted | No (`debate-synthesis.md:20`) |

## Scope

- **Project rows** come from every Project that Home shows. A Project is not owned by one Profile.
  Its spaces can sit on different Profiles (`GLOSSARY.md:109-118`).
- **Profile rows** (bookmarks, downloads) come only from the current window's Profile. There is no
  all-Profiles switch. "All Profiles" is a settings scope, not a view (`GLOSSARY.md:156-160`).
- **The Source column** explains the boundary. It shows the Project name for Project rows and "Your
  profile · Work" for Profile rows.

## Merge or replace

- **Merge the Profile Library in.** Bookmarks become one kind, with Folders and Collections as filters.
  ⌘⌥B opens Library › Bookmarks.
- **Replace the Downloads page.** ⌘⇧J opens Library › Downloads. A download stays a file until you
  attach it to a Project (61).
- **Keep History and the Glance archive separate.** They do different jobs and have different shapes.
- **Conflict (Rule 7).** Page 62 says the Library "renders in the Project rail, not as a standalone
  full-page destination" (`62:47-52`). I would keep the rail for saving during work. Finding things
  across Projects happens outside the work, so it needs a full page. Founder to pick.

## Name

| Name | Collision | Verdict |
|---|---|---|
| **Library** | Profile Library (`GLOSSARY.md:602`); Knowledge called "library" in prose (`:661`) | **Pick.** Merging removes the clash. |
| Shelf | None. Research used "calm personal shelf" (`research/2026-08-20-helium…:192`) | Runner-up; the name for option 2 |
| Everything | Close to the retired "Everywhere" (`GLOSSARY.md:159`); also promises history | No |
| Your things | None | Plain but clumsy ("open Your things") |
| Collection | **Hard clash** (`GLOSSARY.md:616`) | No |
| Archive | **Clash** with the Glance archive (34) and Scratch "archived" (`:776`) | No |
| Kept | **Clash** with Knowledge's "Kept" section (`debate-synthesis.md:51`) | No |
| Saved | **Breaks** the rule that "save" is Profile-only and "capture" is Project-only (`62:119-121`) | No |
| Stash | None | Slangy; sounds hidden or temporary |

None of these is on the banned list.

## Shape

- **Table first:** Name · Kind · Source · Made by (You / Run) · Last activity. A **grid toggle** helps
  when there are pictures.
- **Recent is the default view.** Kind chips sit on one line. Source and Made-by wait behind Filter.
- **No "Make something new" button.** Dunton is a browser. The empty state says how things arrive.
- **How it differs.** Knowledge covers one Project, holds statements, and feeds the model. The Library
  covers all Projects, holds only openable things, and **never feeds the model**.
- **How you reach it:** ⌘K, a "Library" line on Home, ⌘⌥B, and ⌘⇧J. No sidebar icon.

```text
Library                                        [Search everything ⌘F]  ▤ ▦
Recent · Pages · Notes · Files · Threads · Made · Bookmarks · Downloads  Filter
────────────────────────────────────────────────────────────────────────────
Name                    Kind      Source                Made by   Activity
Q3 pricing comparison   Made      ● Halden              Run 412   Today
Lease draft v3.pdf      File      ● Flat move           You       Nov 2
☆ Figma shortcuts       Bookmark  Your profile · Work   You       Oct 30
setup-1.4.dmg           Download  Your profile · Work   You       Oct 29
────────────────────────────────────────────────────────────────────────────
Row: Open · Open in Glance · Where from? · Copy to Project… · Show in Finder
```

## Power only a browser has

- **Where from?** shows the source page, the date, the space, and the Run that made it, if any.
- **Open in Glance** lets you look without leaving (30/31).
- **Capture to Project** turns a bookmark or download into a Project thing, with a receipt. It stays
  the only way across (`62:36`).
- **Copy to Project…** copies a thing with its source. Nothing moves silently.
- **Send to a Run** appears only on Project rows, for that Project's Runs.
- **Local files** show their real path and have Show in Finder.

## Privacy rules

1. You never see another Profile's bookmarks or downloads.
2. **Never model context.** No Run, assistant, or Knowledge search reads the Library (`62:91`;
   ADR-0025:49-52).
3. Bookmark rows wear Profile dress and the star. Project rows wear the Project's colour (`62:111`).
4. A Project row shows only where Home shows that Project. If its source space is on a Protected
   Profile, it reads "a protected space" until you unlock that Profile. A hidden Profile's name never
   shows (`GLOSSARY.md:448-458`).
5. Proposals that nobody has accepted never show.
6. "Shared with you" holds Project Share snapshots only. They are read-only and name the sender.
   Profile rows never appear in a shared or Team view.
7. A Private window offers no Library and adds nothing to it.
8. During screen sharing (if Dunton can detect it), rows from sensitive spaces such as Banking collapse.

## Three bold ideas

1. **"Changed since you kept it"** marks kept pages that have changed and shows what changed. *Risk:* it
   means background fetches nobody asked for, and those could carry your cookies.
2. **Same file, two places.** "This download is already in Halden." *Risk:* this sits closest to
   crossing the one-way mirror, so it must stay a display hint.
3. **Drag to place.** Drag a row onto a space to open it there, or onto a Project to capture it.
   *Risk:* accidental captures, so it needs a confirm step and a receipt.

## Three biggest risks

1. **The ADR-0025 falsifier.** Bookmarks next to Project things may look like Project knowledge. Test
   this first: ask "can the Halden assistant see Figma shortcuts?" If people answer wrong, choose
   option 2.
2. **Pile-up.** Imported bookmarks and installers can bury what you made. Recent hides imported
   bookmarks you have not opened and downloads older than 30 days.
3. **The rail-versus-page conflict with 62.** Left open, it will produce two drifting designs. It needs a
   founder pick and then an ADR-0025 amendment.

**Confidence:** 65% for the merged Library; 60% for the name "Library" (Shelf if option 2 wins).
