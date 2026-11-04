---
surface: platform
---

# The future of the desktop web

What we believe about how time on the desktop web will be spent, and the
shifts Dunton is built for. Cite by ID. Each thesis names what would falsify
it; see the [soul README](README.md) for how theses are amended.

## The frame

Desktop web time is becoming **work-shaped time**. Feeds and entertainment
have already moved to phone and TV. What stays on the desktop is operating
web applications, communicating, researching, creating — and, newly,
supervising agents. "The future of web exploration on the desktop" is
therefore the future of *working through* the web.

Three signs of the shift, visible now:

- **pages visited per task** goes down;
- **intent per session** goes up;
- **actors per session** goes from one (the person) to several (the person
  and their agents).

## Where the time goes

| Bucket | Today | Direction |
| --- | --- | --- |
| Operating web applications (mail, issue trackers, banking, admin, SaaS) | largest share | stays large; a growing slice is performed by agents inside the person's own sessions |
| Research, comparison, reading | large | collapses into ask → synthesized answer → open one or two pages to verify or act |
| Communication (mail, chat, meetings in the browser) | large | flat; agents triage and draft |
| Creation (documents, design, editors, IDEs in the browser) | growing | keeps growing; the browser is the creation host |
| Entertainment, feeds | shrinking on desktop | keeps shrinking |
| **Agent supervision** (review what ran, approve, redirect) | ≈ 0 | new bucket; plausibly 10–20 % of knowledge-work browser time |

## The nine shifts

### W-01 — Retrieval is delegated

**Claim.** Finding was the browser's core job — address bar, search, tabs,
bookmarks. Agents now do the finding. The browser's value moves to
**orientation and trust**: what did I learn, from where, what did I decide,
what is pending.

**Why we believe it.** Answer engines and assistant search already replace
the ten-tab comparison for most questions; the person opens pages to verify
or to act, not to discover.

**Falsified if.** People keep opening and reading many pages per task even
when a trusted synthesis is one keystroke away — verification by reading
stays the norm rather than the exception.

**For Dunton.** Navigation primitives are table stakes, not the product. The
product is the record of what was learned and decided, with its sources. The
*verify* step needs a first-class surface (source-anchored reading, claim
beside page); today that is research-tier
([site lenses](../architecture/11-site-lenses.md)), not product-tier.

### W-02 — The unit of value moves from page to state

**Claim.** A page is a document; the thing a person wants back is the *state
of the work* — objective, resources, decisions, what changed. Tabs were never
the work; now it is obvious. Browser history becomes nearly useless; project
memory becomes the thing actually wanted.

**Why we believe it.** This is Dunton's founding observation
([DUNTON.md](../DUNTON.md), product thesis). The rise of Projects in
assistant products and the failure of history as a re-finding tool both
support it.

**Falsified if.** Rediscovery built on history and flat memory (timelines,
journeys, semantic history search) proves sufficient for multi-week work, and
people do not form durable containers even when offered zero-cost ones.

**For Dunton.** The Project is the unit of value; Views are disposable. Every
surface should make the state recoverable without the tabs.

### W-03 — Content is consumed through transforms, not raw

**Claim.** Summarize, translate, extract, compare, re-layout: the page is a
source and the consumed artifact is derived. Provenance becomes a feature,
not a footnote.

**Why we believe it.** Multi-tab summarizers, reading modes, and
answer-with-citations are already the default consumption path for long or
many sources.

**Falsified if.** Derived views lose trust and people revert to reading
originals as the default rather than as the check.

**For Dunton.** Every derived artifact carries its sources, the time they
were read, and what was selected. A transform without provenance is a chat
log. Explicit, source-anchored site lenses are the right shape; they should
move from "later" toward the core as the verify step grows.

### W-04 — Web applications become bodies for agents; the browser holds the keys

**Claim.** Computer-use, MCP, and agent browsing make every web application
an actuator as much as an interface. Agents need the person's authenticated
sessions. Those sessions live in the browser. The browser therefore becomes
the **credential and identity host for agents** — whether vendors intend it
or not.

**Why we believe it.** Every agentic browser and browser extension operates
inside the person's logged-in sessions; no vendor has a better place to put
the keys.

**Falsified if.** Agent access moves decisively to server-side, per-service
delegated auth and the browser session stops being the path of least
resistance.

**For Dunton.** Profiles, named spaces, and time-bounded Run Grants are the
product, not plumbing. Whoever holds Profiles holds the keys; Dunton Browser
must hold them well and legibly.

### W-05 — Identities multiply

**Claim.** Personal, work, client A, client B, agent-only service accounts.
Profiles go from a power-user feature to a basic need.

**Why we believe it.** Contract and portfolio work, plus agents that should
not act as the person, each add identities. Credential hygiene demands
separation.

**Falsified if.** Single-identity SSO and delegated agent identities absorb
the need, and people stop caring which identity a window holds.

**For Dunton.** "Profiles isolate; spaces organize"
([ADR-0012](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md))
is the right separation. Every label shows its Profile; no surface mixes
them.

### W-06 — Continuity beats navigation

**Claim.** Work spans weeks; browsers today offer no continuity beyond open
tabs and history. The decisive feature is re-entry: where was I, what changed
while I was away, what needs me.

**Why we believe it.** Orientation loss across chats, projects, and
workspaces is the founder's observed cost ([DUNTON.md](../DUNTON.md),
strategic opportunity).

**Falsified if.** Assistants with long memory make re-entry trivial from a
single prompt and people stop wanting a structured re-entry surface.

**For Dunton.** The re-entry brief and Attention Inbox
([product/04](../product/04-reentry-brief-and-attention-inbox.md)) are core,
not accessories. They are also where deferred classification happens
([F-02](02-strategic-forks.md#f-02--how-projects-form-explicit-inferred-or-deferred)).

### W-07 — The human's job becomes review

**Claim.** As agents do more, a growing share of browser time is reviewing
diffs, transcripts, and outcomes; approving; redirecting. The browser must be
a *review surface*, not only a rendering surface.

**Why we believe it.** Coding agents already turned engineering into review;
the same shape is arriving for research, communication, and administration.

**Falsified if.** Agent reliability rises so far that people stop reviewing
and accept outcomes unseen — at which point the browser is a log, not a
workbench.

**For Dunton.** Runs with visible transcripts, actions, diffs, and provenance
([DUNTON.md](../DUNTON.md), resident agent model) are the review surface.
Review ergonomics are a first-order design investment.

### W-08 — Ownership is the counter-trend

**Claim.** AI products are racing to hold "memories" on their side. The
reaction — especially from the people Dunton targets — is portable,
inspectable, local-first memory that outlives any provider.

**Why we believe it.** Provider memories have already been lost with product
sunsets; providers change terms; multi-provider users cannot keep their
record in any one of them.

**Falsified if.** One provider becomes so dominant and stable that
portability stops being a felt need, and local-first tooling stays a niche.

**For Dunton.** The Open Project Vault and DPPS are the soul's most concrete
expression: the record belongs to the person, in open formats, across
providers.

### W-09 — Tools wait; the screen rests

*Added 2026-11-03 (founder: "progressive discovery and enhancement should be a
golden rule").*

**Claim.** As the browser gains agents, lenses and Projects, its calmest state
must be its normal state. A tool a person turned on waits out of sight until
the page, the selection, the Project or the person's own habit calls for it.
How many tools exist and how heavy the screen is at rest stop being the same
number.

**Why we believe it.** People leave browsers over clutter and pushed AI. The
browsers people call calm hide more than they show and are not poorer for it.
A person's work changes within a day: the tools for research at noon need not
sit on the screen while they read at night. Control over what appears will
matter more than the count of tools available.

**Falsified if.** People with every tool on cannot find the tool they need at
the moment they need it without help, so a tool that is on but hidden gets used
less than the same tool shown at rest; or people choose permanently visible
controls because contextual reveal makes their work slower; or experienced
people find an adaptive browser more distracting than a stable, fuller one.

**For Dunton.** No interface levels and no global presets. A space is a plain
browser until it remembers; "Set up this space…" says what exists in that space
and starts from a kit (Browse, Research, Build, Banking) in one click; the frame
at rest is the same in every space. A tool that is
on appears in a slot that already exists when a known fact calls for it, or in
one of two fixed slots when the person's own use earned it. The person can
always see why and undo it. Identity, consent and safety stay visible.
See [ADR-0034](../decisions/ADR-0034-browser-shape.md).

## The bet

> **The browser stops being a navigator and becomes a continuity-and-trust
> layer for work done by the person and their agents across many
> identities.**

Dunton is already aimed there. The risks are not in the thesis; they sit at
the forks — see [02-strategic-forks.md](02-strategic-forks.md).

## Thin spots

Where the current corpus is weakest against these shifts:

- **The verify surface (W-01, W-03).** Research collapses into ask → verify.
  Dunton is strong on operate and supervise; source-anchored reading beside a
  claim is still "later" work.
- **Attention and quality (W-03).** As generated content floods the web, "is
  this worth my time" becomes a browser-level feature. Native content
  blocking ([research/03](../research/03-native-content-blocking/)) is framed
  as blocking, not as ranking or trust.
