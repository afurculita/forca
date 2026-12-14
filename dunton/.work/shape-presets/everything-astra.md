**My recommendation is to broaden “Your Library” into one place to find deliberately kept things.** Keep it within one Profile. Confidence: **85% on scope, 70% on the combined surface.** These are design judgments, not test results.

Ranked options:

1. **Broaden Your Library.** Show bookmarks and material from spaces available in this Profile. Keep their ownership visible. This gives people one familiar destination.
2. **Keep separate places, with one search.** Lower design risk. But people cannot browse what they have without remembering a name or category.
3. **Make an Everything timeline.** Include visits, downloads, closed Glances, and kept work. Broadest coverage. Lowest confidence. Useful material would drown in activity.

The recommendation changes an accepted decision. Library currently lives in the rail, and full-page versions were retired. I would retain quick rail access and test an explicitly opened, larger view. That requires revisiting [ADR-0025:178](/Users/afurculita/Developer/dunton/docs/decisions/ADR-0025-profile-bookmarks-and-library.md:178).

**The promise:** “Find your bookmarks and everything you chose to keep, make, or add to your spaces in this Profile.”

A thing belongs because the person deliberately retained it. Merely seeing something does not qualify.

- **Include:** bookmarks, kept pages, notes, accepted facts and decisions, attached files, saved Threads, and adopted Run outputs.
- **Include reusable tools:** added Skills and Workshop apps, behind a Tools filter when those features are enabled. Open their existing manager from the result.
- **Include accepted Instructions in search.** Editing opens Instructions at the top of that Project’s Knowledge. The founder’s decision makes them accepted Memory records. [debate-synthesis.md:46](/Users/afurculita/Developer/dunton/.work/shape-presets/debate-synthesis.md:46)
- **Exclude from the main list:** browsing history, open tabs, Working Sets, raw Run logs, pending proposals, and expired Glances.
- **Downloads enter after explicit attachment or keeping.** Completion alone does not make a download Project material. [61-project-aware-downloads.md:39](/Users/afurculita/Developer/dunton/docs/sitemap/browser/61-project-aware-downloads.md:39)
- **Local files enter through declared Project material.** Library must not scan the computer. Folder browsing remains bounded to an attached Root. [26-open-project-vault.md:64](/Users/afurculita/Developer/dunton/docs/sitemap/browser/26-open-project-vault.md:64)

Artifact is too narrow for this whole set. Resource already covers pages, files, conversations, notes, and outputs within a Project. Neither needs a new storage object. [GLOSSARY.md:7](/Users/afurculita/Developer/dunton/docs/GLOSSARY.md:7), [GLOSSARY.md:743](/Users/afurculita/Developer/dunton/docs/GLOSSARY.md:743)

Scope is **one Profile, across its available spaces**. Name that Profile beside the title. Offer a space filter. Show unassigned bookmarks under “Your bookmarks.”

A Project can have several spaces. Therefore, a space label helps people navigate; it cannot define ownership or access by itself. [DUNTON.md:99](/Users/afurculita/Developer/dunton/docs/DUNTON.md:99)

I would merge the retrieval entrance with Profile Library. I would retain History, Downloads, and Glance archive as specialist destinations. They answer different questions: what happened, what is transferring, and what can be recovered. Glance archive explicitly exists for recovery rather than durable collecting. [34-glance-archive.md:13](/Users/afurculita/Developer/dunton/docs/sitemap/browser/34-glance-archive.md:13)

The Library is a view over existing records. A bookmark and its Project capture remain separate. Listing both never gives a Project access to the bookmark. [ADR-0025:46](/Users/afurculita/Developer/dunton/docs/decisions/ADR-0025-profile-bookmarks-and-library.md:46)

| Name | Collision or weakness | Verdict |
|---|---|---|
| **Your Library** | Existing Profile Library has narrower scope. Requires an explicit amendment. | First choice |
| Library | Also describes Project Knowledge. Bare noun obscures ownership. | Use possessive |
| Shelf | No glossary collision found. Suggests a small curated selection. | Good runner-up |
| Everything | Promises history, credentials, and every file. | Reject |
| Your things | No glossary collision found. Friendly but vague. | Test |
| Collection | **Collision:** existing bookmark grouping. | Reject |
| Archive | **Collision:** Glance recovery; also suggests inactive material. | Reject |
| Stash | No glossary collision found. Suggests temporary hiding. | Reject |
| Artifacts | **Collision:** managed outputs only. | Reject |

Collection’s meaning is established at [GLOSSARY.md:616](/Users/afurculita/Developer/dunton/docs/GLOSSARY.md:616). None of these candidates uses a banned interface word. [.work/browser-redesign/kit/vocabulary.json:13](/Users/afurculita/Developer/dunton/.work/browser-redesign/kit/vocabulary.json:13)

I would start with a **quiet list**. Group by home before ranking by relevance. Existing design notes already require that separation. [62-profile-library-and-bookmarks.md:138](/Users/afurculita/Developer/dunton/docs/sitemap/browser/62-profile-library-and-bookmarks.md:138)

```text
Your Library                         Personal Profile

[ Find something you kept…                    ] [Filter]

Your bookmarks
  Timber suppliers       example.com        Kept Nov 1

In Renovation
  Kitchen measurements   Note               Kept Oct 30
  Supplier comparison    Report             Kept Oct 29

In Learning
  Reading notes          Note               Kept Oct 28
```

Filters reveal kind, space, source, date, and maker. “Made by you” and “Made by a Run” are facets, not permanent tabs. Mixed authorship remains visible in details.

Grid becomes useful for images and visual outputs. Offer it there. A timeline helps when someone remembers when something happened. Keep it as an optional ordering.

No creation banner. No empty category cards. No permanent sidebar icon. Reach Library through the Profile section of the space-label menu and ⌘K. After the first save, a quiet “Open Your Library” link teaches the route. New Tab keeps its existing purpose.

Project Home helps someone resume work. Knowledge helps someone understand and maintain one Project. Library helps someone find an item when its home is forgotten. Home’s existing brief puts the objective and resume point first. [03-new-tab-project-home.md:60](/Users/afurculita/Developer/dunton/docs/sitemap/browser/03-new-tab-project-home.md:60)

The browser advantage is the return journey. A result can open its source website, reveal its local file, or open in a named space with the right sign-in. Glance is a selection action when enabled. Cross-space opening creates a fresh view in the destination window. [ADR-0012:105](/Users/afurculita/Developer/dunton/docs/decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md:105)

Three bold ideas worth testing:

1. **Follow the trail.** Expand a report into its source pages, captured dates, notes, and producing Run. Risk: incomplete lineage can imply false certainty.
2. **Build a space from a selection.** Gather related items and review what will enter a new Project. Risk: copying can look like moving and leave confusing duplicates.
3. **Remember why, not the filename.** Search the person’s save notes and permitted local content. Explain each match. Risk: people may assume every visited page was indexed.

Privacy rules:

- Never combine another Profile’s browser records, snippets, thumbnails, or counts.
- Keep Library private. Sharing starts from an explicit selection. Banking material must not appear in shared previews or suggestions.
- Same-Profile spaces provide organization, not isolation. [ADR-0012:68](/Users/afurculita/Developer/dunton/docs/decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md:68)
- Keep unadopted proposals in Review.
- Searching grants no model access. Sending items to a Run requires selected context and a Run Grant. Bookmarks require capture first.
- Cross-Project transfer uses reviewed sharing with provenance. It never transfers credentials. [GLOSSARY.md:587](/Users/afurculita/Developer/dunton/docs/GLOSSARY.md:587)

The three biggest risks are **ownership confusion**, **an overfull screen**, and **a misleading completeness promise**. Test those before styling. Ask someone to find a forgotten item, explain who can use it, and identify why a recent download is absent.

*No files changed. TRACKER.md could not be updated in this read-only session.*