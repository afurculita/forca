---
surface: platform
---

# Strategic forks

A fork is a place where a reasonable competitor chooses the other branch.
Each entry states both branches fairly, the branch Dunton takes, the
conditions under which it wins, the condition under which it loses, and what
would change the position. Cite by ID.

## F-01 — Who hosts whom: browser hosts assistant, or assistant hosts browser

**The fork.** Either the browser is the center and assistants are bindings
into it, or the assistant is the center and the browser is its body.

**The case for the assistant as host.**

- People have a relationship with the assistant — its memory, its voice — not
  with a browser. Intent is expressed there; the browser is plumbing.
- Distribution follows the assistant. No new browser has won on features.
- Neutral hosts get squeezed: third-party mail and multi-messenger clients
  lost to "good enough" from the provider that owns the default.
- Consumers do not want to choose providers. Neutrality is a power-user
  value.

**The case for the browser as host.**

- The strongest vendor tried the other branch and withdrew: ChatGPT Atlas was
  sunset on 2026-08-09 in favour of "ChatGPT/Codex for browser-based work" —
  the assistant *inside* existing browsers
  ([research/00, critical status corrections](../research/00-ai-browser-landscape/findings.md)).
  The Browser Company's path — Arc → Dia → acquisition by Atlassian (2025) —
  reads the same way from the other side: the standalone AI browser is not a
  business; the browser as a *work surface* is.
- Identity and sessions live in the browser, and agents need them
  ([W-04](01-future-of-the-desktop-web.md#w-04--web-applications-become-bodies-for-agents-the-browser-holds-the-keys)).
  An assistant-hosted browser is one assistant, one identity model. Real work
  is multi-identity and multi-assistant. Run Grants only make sense with a
  neutral host.
- Durable work must outlive the provider
  ([W-08](01-future-of-the-desktop-web.md#w-08--ownership-is-the-counter-trend)).
  Atlas users' browser memories ended with Atlas.

**Position.** The browser hosts. Assistants are provider bindings; an opened
conversation is a native tab that is a *view* into a Project; the Project
outlives every provider.

**Wins when** work is multi-identity, multi-provider, and must outlive the
provider — founders, consultants, anyone with client identities or more than
one assistant.

**Loses to** the incumbent browser hosting the incumbent assistant with
good-enough project memory ("Chrome + Gemini with Projects"): already
installed beats better-and-neutral for single-assistant users. **Not** to an
Atlas-shaped product.

**Hedge already in place.** Dunton for Chrome rides the incumbent's
distribution — the move OpenAI just made — while Dunton Browser owns
Profiles. Both surfaces exist for this reason; the docs should say so in
these terms.

**Do not** compete on assistant quality. Compete on where the record lives
and how many assistants' work converges there.

**Would change the position.** A single assistant reaching browser-level
distribution *and* true multi-identity, multi-provider, portable project
memory; or evidence that Dunton's target users are content with one
provider's memory.

## F-02 — How Projects form: explicit, inferred, or deferred

**The fork.** Either the person files work into Projects explicitly, or the
system infers Projects from behaviour, or — the branch Dunton takes —
capture is explicit and *classification* is deferred and proposed.

**The case against explicit Projects.**

- Every "organize your browser" product became a power-user niche: Arc
  Spaces, Chrome tab groups, assistant Projects used by a minority while the
  mass behaviour is a flat list.
- Capture is the worst moment to ask "which Project?" Each prompt is a tax;
  taxes compound into abandonment.
- Cold start is a trap: empty Projects have no payoff, so nothing is filed,
  so nothing accumulates. Flat memory solves cold start by capturing
  passively.

**The case against inference.**

- Inference is surveillance-shaped: it requires reading history across
  everything. The people who want an Open Vault and provider neutrality are
  exactly the people who reject that. The Steward boundary in
  [DUNTON.md](../DUNTON.md) is the product, not timidity.
- Wrong containers are worse than none. Grants are per-Project; a misfile
  leaks context into the wrong Run. In flat memory a misfile is a nuisance;
  in Dunton it is a security event.
- People organize when the container pays — developers file into
  repositories without complaint because the repository *is* the unit of
  work. The friction is organizing with no payoff, not organizing.
- Flat browser memory was tried at the largest scale and withdrawn (F-01).

**Position — deferred classification.** The cost is not the container; it is
the *timing* of the classification decision.

1. **Capture is one gesture into a known place, never a prompt.** In Dunton
   Browser every Window is bound to a space and every Project space to a
   Project, so capture inside a Project window is zero-decision. Outside a
   Project, capture lands in the Profile's **General inbox**. The extension
   has no Window binding, so its default is last-used Project plus the
   General inbox.
2. **Filing happens later, in batch, at re-entry.** The Steward proposes
   "these captures belong to Project X / look like a new Scratch" using
   **captured resources only** — which it may see — never browsing history.
   The Attention Inbox is the filing surface.
3. **Scratch is the default new container; mode is inferred by lifecycle.**
   "New Scratch" is one word. Whether it becomes an Area or a Project is
   decided by what happens to it over weeks, not at creation.

Formation cost becomes "I kept this." Classification cost becomes "accept a
proposal when I come back."

**Resolves** the open question in
[brainstorming/08](../brainstorming/08-product-risks-and-open-questions.md)
("should users explicitly choose Area, Project, or Scratch, or should
lifecycle infer it?"): the person captures explicitly; the Steward proposes
filing from captured data; lifecycle infers mode.

**Keeps** the MVP rule "no project inference"
([product/08](../product/08-dunton-for-chrome-mvp.md)) — sharpened to "no
inference *from browsing*", so it is not read as forbidding filing proposals
from captures.

**Would change the position.** Evidence that target users abandon at the
capture gesture itself (not at classification), or that proposal acceptance
at re-entry is too low to form Projects — in which case the General inbox
must become a richer flat workspace and Projects a promotion from it.

**Amended 2026-09-11 (founder decision).** Inference *from browsing* is no
longer ruled out. Dunton may observe browsing and propose from it — detected
activity ("shopping in the Work Profile"), routing suggestions, and filing or
new-Scratch proposals from a browsing journal — when observation is on for
that Profile and the person can see everything it did. Detection starts on
in new Profiles that use AI; every observation setting stays the person's
to change. The protection
moves from blindness to transparency: every background read, suggestion,
action, and model call is logged in plain, navigable, deletable files;
nothing leaves the device unless the person enabled it; and observation
informs, it never authorizes. Both objections above still bind, but are
answered differently. *Surveillance-shaped*: surveillance is watching the
person cannot see or stop, which the log rules out. *A misfile is a security
event*: observation grants no authority, and a suggestion becomes an action
only through a person or a person's saved rule. Capture stays one gesture;
filing stays a proposal. The **Keeps** paragraph above is superseded. Evidence:
Aside ships observed episodic memory with view, edit, and delete
([research note](../research/2026-09-11-aside-analysis-and-dunton-implications.md)).
The mechanism, and the list of contracts that still say otherwise, is
[RFC-0018](../rfcs/RFC-0018-transparent-observation-and-activity-log.md);
until it is dispositioned, those contracts remain normative.

## The reframe

The question under both forks is not "who hosts whom" or "who files". It is
**where does the durable record live.** Dunton's answer: with the person, in
open formats, across providers and identities. Every other answer in the
market is: with us.
