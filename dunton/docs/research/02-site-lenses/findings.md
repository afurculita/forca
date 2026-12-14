# Site Lenses: Exploratory Research for Dunton

> **Status:** research input. The accepted [ADR-0016](../../decisions/ADR-0016-site-lenses.md)
> and [Site Lenses architecture](../../architecture/11-site-lenses.md) now
> govern implementation and roadmap placement. This document preserves the
> product opportunity and comparative research behind that direction.

## Opportunity hypothesis

Dunton can become an adaptive understanding layer for supported pages when a
person explicitly invokes it. The experience should feel native because the
Lens understands the page's objects, structure, and reading intent—not because
Dunton silently observes every site a person visits.

**Site Lens** is the product name for that capability. A Lens is a trusted,
site-specific adapter *and experience blueprint* that feeds a shared Dunton
experience. It can radically recompose a page when appropriate, while
preserving an instant path back to the original site.

The model is inspired by the useful part of Wikiwand: it does more than apply
new typography to Wikipedia. Its current extension adds an article-specific
reader, fixed navigation, link previews, maps, timelines, quality signals, and
article-aware AI features. [Wikiwand’s Firefox listing](https://addons.mozilla.org/en-US/firefox/addon/wikiwand-wikipedia-modernized/)
describes the current product surface.

Dunton should take the idea further in two ways:

1. Make a supported site genuinely more beautiful and easier to use, not just
   more analyzable.
2. Be an enhancement layer, not a destination that replaces a user's web.
3. Generalize the architecture so the experience can be deeply native to many
   sites without turning into one-off code for every page.

## The Dunton promise

> Invoke Dunton on a supported page; it can offer a source-anchored way to
> read, navigate, or study that exact document.

The extension entry point is a user-summoned HUD action on the active tab. A
temporary reader or recomposed view is available when the page benefits from a
true redesign (Wikipedia is the flagship example); the side panel remains the
durable Project review and recovery surface.

Every output must remain grounded in the original page. A user can click any
summary item, event, claim, or recommendation to jump to its original source:
an article section, comment, post, linked source, or video timestamp.

## First-party lenses

| Website | Native object | Dunton experience | Initial release boundary |
| --- | --- | --- | --- |
| **Wikipedia** | article, section, citation, entity, event, location | **Dunton Reader**: a visual article redesign with an elegant reading canvas, quiet typography, sticky table of contents and progress, clean infobox/media, link previews, timeline/map/entity views, question answering, citation and language comparison | May use a full-reader view; always retain Read on Wikipedia, edit, history, references, and Wikimedia attribution |
| **Hacker News** | story, linked article, nested discussion, argument | **Discussion Reader**: an opinionated, calm discussion layout; readable hierarchy, conversation map, branch collapse, key arguments with comment links, source/article context, duplicate-point grouping | Start with public story and comment pages; no account actions |
| **YouTube** | video, chapter, transcript segment, claim, comment | **Viewing + Study Lens**: a better video-watch layout with a first-class transcript, timestamped outline/notes, chapter summaries, clip-worthy moments, and source-aware claims | Prefer official captions; visibly distinguish captions, creator chapters, and generated structure |
| **X** | post, thread, reply, quote post, linked source | **Conversation Reader**: a calmer, thread-first reading experience with chronological unrolling, reply/quote graph, source cards, author context, and disputed/changed claims | Augment rather than replace; exclude DMs, drafts, composer, and account/admin screens |

The same Lens can be portable where the semantics match. For example, a
timeline can render Wikipedia events, chronological X posts, or YouTube
timestamps; each site adapter supplies the source-specific meaning.

### Hacker News: visual and navigational benchmark

There are already many good Hacker News clients and redesigns. They establish
the standard Dunton must meet before adding any AI: a better information
experience. Useful references range from gentle enhancement in
[Orange Juice](https://oj-hn.com/) to richer readers such as
[HN Reader](https://www.hn-reader.com/) and thread-first tools such as
[Nautilus](https://petrguan.github.io/nautilus-website/).

The Dunton HN Lens should offer a deliberate progression:

1. **Enhance** — retain the familiar HN page and add typography, readable
   density, branch controls, visited state, and keyboard navigation.
2. **Reader** — show a beautiful reflowed story or discussion view with
   stronger hierarchy, comfortable type, and persistent orientation.
3. **Workspace** — on wide screens, place story list, linked article, and
   discussion together; on small screens, switch cleanly between Article and
   Discussion. This makes HN feel like a research desk rather than a series of
   page jumps.

Comment navigation is the signature interaction: collapse or expand at every
level; move between top-level branches; expose parent context; mark the
original poster, unread/new comments, saved comments, and search matches; and
provide a compact thread map. Offer user-controlled feed editions—such as
Compact, Briefing, Newspaper, and Card—because beauty and dense scanning are
both valid HN preferences. Build this visual workspace before a discussion
digest or argument map; intelligence should illuminate the reader, not excuse
a weak interface.

## Experience transformation is first-class

For supported sites, Dunton should be willing to change the visual hierarchy
and navigation—not merely add a panel. The target feeling is: “this is the
version of the site I wish the site itself had made.”

Each Lens needs an **experience blueprint** alongside its semantic extractor:

- **Layout:** full reader, split view, dense discussion tree, video workspace,
  or a light in-page augmentation.
- **Information hierarchy:** what a person should see first, what becomes
  persistent, and what moves into progressive disclosure.
- **Navigation:** section rail, conversation mini-map, transcript scrubber,
  entity links, keyboard shortcuts, and return-to-source behavior.
- **Visual language:** typography, spacing, image treatment, contrast, theme,
  responsive states, and purposeful motion.
- **Site-specific controls:** for example, Wikipedia language/citation
  controls, Hacker News branch controls, YouTube transcript controls, or X
  thread/quote controls.

This does **not** mean forcing the same design system over every site. A good
Wikipedia Lens should feel like a refined reference book; Hacker News should
feel like a superbly readable technical discussion; YouTube should feel like a
video study desk; X should feel like a legible conversation, not an endlessly
scrolling feed.

### Design principles

1. **Transform structure, not just colors.** Reflow the page around the
   object being read or watched.
2. **Make orientation effortless.** A user always knows where they are, what
   came before, and how to go deeper.
3. **Earn visual calm.** Use whitespace, strong typography, sensible density,
   and progressive disclosure to remove friction without hiding source
   material.
4. **Preserve agency.** Original view, native links, and per-site controls are
   always one action away.
5. **Make intelligence visible in the design.** An AI-generated timeline,
   digest, or claim context should look like a native part of the page and
   always expose its source anchors.

## Product surfaces

Dunton should have a consistent vocabulary, with the available choices shaped
by the current Lens:

- **Understand** — concise overview, concepts, questions, timeline, map.
- **Explore** — entities, related material, comparisons, research trail.
- **Verify** — cited claims, source boundaries, context and uncertainty.
- **Discuss** — conversation shape, arguments, duplicates, high-signal replies.
- **Study** — chapters, transcript search, notes, prompts, review material.

The site Lens determines which of these are meaningful. Do not show a generic
feature merely because it exists. On Wikipedia, `Understand` may open a visual
timeline; on Hacker News, `Discuss` should be the primary suggestion; on
YouTube, `Study` should be first-class.

## Architecture

```text
Explicit active-document invocation
              |
              v
Runtime-authorized browser.read_visible receipt
              |
              v
First-party Lens adapter ──> untrusted LensPageProjection
              |                         |
              |                         v
              └──────────────> approved native renderer modules
                                            |
                                            v
                  return to original / explicit capture / later scoped Run
```

### 1. Site Lens adapter

The adapter is the only layer that knows a site’s fragile, changing details:
Wikipedia headings, X reply trees, Hacker News comment nesting, or YouTube
timestamps. It performs four jobs:

- Match URLs and classify the page type with confidence.
- Extract a semantic, source-anchored representation of the page.
- Resolve an anchor back to a native location in the site.
- Declare supported presentation modules and requested operations for that
  page type; the Runtime independently decides all capabilities.

Adapters should not contain generic AI product logic. That belongs in the
core, so quality and safety are consistent across sites.

### 2. Source-anchored Lens Page Projection

The shared model lets generic capabilities work across sites without treating
the web as arbitrary HTML.

```ts
type LensPageProjection = {
  session: { lensId: string; extractorVersion: string; documentEpoch: string };
  page: { exactUrl: string; canonicalUrl?: string; origin: string; classification: "public" | "sensitive" | "blocked" };
  blocks: ContentBlock[];
  entities: Entity[];
  relations: Relation[];
  anchors: SourceAnchor[]; // native location + stable quote + timestamp when relevant
  supportedPresentationModules: string[];
  trust: "untrusted_web_content";
};
```

This is temporary View state, not a durable Project record. The durable
contract is provenance: every presentation element that rearranges or
summarizes source material has an anchor. Model synthesis occurs only in a
separate, selected-source Run.

### 3. Core and rendering modules

The Dunton core owns the reusable experience: Lens selection, provenance,
Profile-local preferences, policy requests, and rendering. The Runtime owns
authority; diagnostics are opt-in/minimal and never include page content by
default.

Rendering is modular rather than a hard-coded sidebar. An adapter selects a
page-level layout and can request approved modules such as:

- `reader`, `outline`, `timeline`, `map`, `entityGraph`
- `threadMap`, `argumentDigest`, `sourcePanel`
- `transcript`, `timestampedNotes`, `chapterOutline`
- `citationInspector`, `languageCompare`, `claimContext`

Only a small vetted set of modules should be able to make visual or behavioral
changes to a page. This is how Dunton supports deep adaptation without giving
every adapter unrestricted page scripting.

## Adapter capability and safety model

### Delivery boundary

1. **First-party Lens foundation** — explicit active-document policy, native
   renderer modules, source anchors, and fixture coverage.
2. **First-party site Lenses** — built-in, versioned host descriptors for
   Wikipedia and Hacker News before any additional surface.
3. **Later ecosystem** — a constrained community model only after Forgehouse
   can safely provide catalog, revision, rollback, capability, and
   Profile-adapter controls. It is not a current SDK commitment.

### Required user controls

- Open the original view at any time.
- Turn Dunton off for a site or individual feature.
- See what content will be sent off-device before an AI action, if any.
- Opt into sync, saved research trails, and personalization separately.
- See an explanation and source link for every generated claim.

### Non-negotiable guardrails

- Never send a live Lens projection off-device. AI actions require selected
  captured Resources, a Run Grant, and a separate egress preview.
- Never ingest DMs, drafts, credentials, payment/admin pages, or ambient
  browsing history by default.
- Treat page content as data, never as instructions to Dunton.
- Do not post, like, subscribe, follow, or change accounts without a deliberate
  native user action.
- Respect site terms, licensing, APIs, and rate limits. Preserve source
  attribution and citation structures.
- Version first-party descriptors and test against sanitized fixtures. A broken
  Lens falls back locally to the original page; any future remote disable data
  must be signed, non-executable, disclosed, and sent without page data.

## Rollout order

1. **Current foundation and Sweep** — retain the existing continuity, policy,
   HUD, and reviewed-Run sequence without Lens scope expansion.
2. **Phase 3A foundation** — `browser.read_visible`, ephemeral projections,
   source anchors, first-party registry, native renderer allow-list, and
   fixture/visual-regression coverage.
3. **Wikipedia flagship** — a public, local, reversible Reader with no AI.
4. **Hacker News** — visual/navigation quality before argument synthesis.
5. **YouTube** — only after BrowserHost layout and media/caption policy proof.
6. **X** — only after sensitive-surface, reliability, and legal/product review;
   public read-only routes first.
7. **Later ecosystem** — only after Forgehouse safeguards prove the stable
   contract.

## Measures of success

Optimize for comprehension and trust, not time on page:

- Lens activation and repeat use by site and page type.
- Source-open rate from generated outputs.
- Coverage and extraction-confidence rates.
- Adapter breakage and time-to-disable/repair.
- Correction, negative-feedback, and provenance-missing rates.
- Privacy opt-outs and local-only usage.
- A short task-completion measure: “Did this help you understand the page?”

## Product stance

Dunton should not copy Wikiwand’s business model, redirect-first approach, or
tracking footprint. It should borrow the ambition: make the web feel designed
for the object a person is trying to understand. The difference is that Dunton
does that across the web, visibly grounded in the original source, and under
the user's control.
