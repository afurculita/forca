---
page: 06-llm-conversation-tabs
section: shell-foundation
status: proposed
phase: 5
prerequisites: provider-binding adapter, BrowserHost proof gate
---

# 06 — LLM conversation tabs

## Purpose

Make an LLM conversation feel as native to Dunton Browser as a web query: a
person opens it, sees it in the ordinary tab strip of a named browsing space,
moves or pins it within that space, and comes back to it without leaving the
Project's navigation model. A Thread is a durable `conversation` Resource; its
open tab is a tab instance held by a device-local View. The distinction is the
safety and recovery contract behind a deliberately familiar interaction.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | The person opens a Thread from a Project chat rail, Project Home, command surface, search result, or an explicit selected restore into a named space. An already-open tab instance is focused rather than duplicated in the same named space unless the person chooses another same-space placement. |
| Visible content | An ordinary browser tab with the Thread title, a provider/continuation indicator, Project identity, and only meaningful activity state such as streaming, needs attention, reference-only, unavailable, or missing. Window chrome, rather than a per-tab identity check, names the tab strip's one named space and backing Profile. Provider, Project, space, and Profile remain distinct facts. |
| Allowed actions | Open/focus; pin, reorder, split, close, reopen, and move a tab instance between local Views **in the same named space**; explicitly open a fresh instance in another named space; inspect the Thread's provenance/binding; open its external reference; explicitly import selected provider material or keep a selected source/finding in Project Knowledge where an adapter supports it. |
| Identity and route | A provider-backed continuation follows the normal RoutePlan into one resolved named Browser Context. A provider Project Binding cannot select a Profile or prove that a person is signed in. If no space is selected or saved, ordinary external fallback is the Profile's General space, never an inferred Project. |
| Preserved data | Thread identity, Project membership, provider reference, and explicitly imported material are Runtime-owned Project data. Tab-instance position, pinning, scroll, and unsent draft state are View-local. Closing a tab does not write an archive/delete state. |
| Durable owner | Runtime owns conversation Resources, Project Bindings, and explicit imports; browser core owns native tabs and View restoration; an adapter reports only its supported capabilities. Browser core and Runtime validate independently before a Project-affecting operation. |
| Recovery / next state | `open → focus/continue`; `unavailable → inspect reference or retry`; `continuation unsupported → open the provider URL as a normal web tab`; `missing externally → preserve the Thread reference and explain`; `close → tab instance removed from View, Thread remains`. |
| Focus / accessibility | Opening moves focus into the tab's document; tab labels name a Thread and provider without relying on an icon or color; streaming/activity changes announce once without reading message content aloud; closing restores focus according to normal browser tab behavior. |

## Required states

- **Thread in the Project rail** — a durable conversation Resource is visible
  but does not consume a tab until the person opens it. The rail's job is
  showing what the Project **has**; it is a different list, with a different
  meaning, from a Run composer's chip row of exactly what the model **gets**
  ([17d](17d-native-run-workspace-and-review.md)), and the two are never
  styled alike.
- **Command-originated Thread** — a local command lookup remains transient,
  but an approved model-backed **Ask** creates or resumes a named Thread. The
  command box may display its first response, then opens/focuses this ordinary
  tab instance; it never creates a hidden parallel transcript.
- **Open / active** — the Thread occupies an ordinary tab instance in a local
  View. Its Window contains only this named space, and it has the same
  keyboard, pinning, reordering, split, and close behavior as web tabs.
- **Already open** — selecting the Thread focuses its existing tab in the
  selected named space rather than creating quiet duplicates there.
- **Streaming or attention** — only adapter-reported, meaningful activity is
  shown. The browser never fabricates a live provider state or exposes hidden
  model reasoning.
- **Reference-only** — a portable Thread reference exists, but no compatible
  continuation is available. The person can inspect provenance, reopen the
  external reference, or explicitly import material if later supported.
- **Provider unavailable / sign-in needed** — state the exact limitation and
  offer a safe retry or external route. Do not inspect cookies, probe account
  state, or turn an unavailable continuation into a missing Project.
- **Externally missing or deleted** — retain the local Thread record and its
  provenance. A person chooses whether to archive the Resource; Dunton never
  silently deletes it because the provider no longer returns it.
- **Restored** — a selected recent or pinned Thread returns as a new tab
  instance in the selected named space using its durable Resource reference.
  It does not silently restore provider session state or submit an unsent
  draft.

## Boundaries

A conversation tab is not a new canonical tab type, a Profile, a provider
session, a Run, or a global memory pool. Opening it does not import messages,
create Project Knowledge, send Project context to a provider, grant
model/egress access, or establish a provider Project Binding. A person may
explicitly keep selected imported material with its provenance; an
agent-generated interpretation remains a Knowledge proposal. Dunton for Chrome may link to this resource but must
not draw its own tab strip; native conversation-tab behavior belongs to Dunton
Browser only.

Every conversation tab in a Window has that Window's exact Browser Context.
Moving it to another Window is a same-space View operation only. Opening the
same Thread in another space is a fresh navigation; it never re-parents a live
provider page or claims to transfer session, scroll, form, or unsent-draft
state across spaces.

Opening is read/navigation only. A direct message typed by a person into a
provider's own page is an ordinary browser action and sends no Dunton context.
Any Dunton-managed send/continue, transcript access, or Project-context
projection uses a disclosed adapter capability through Connection → Binding →
time-bounded Run Grant, with the applicable egress/review path. A Thread is
never itself a Run, credential, or authority grant.

## UX laws

- **Jakob's Law** — a Thread tab obeys the normal tab model. A person should
  not learn a separate chat-navigation system to focus or close it.
- **Doherty Threshold** — focusing an already-open Thread must be immediate;
  a Project rail that feels like it reloads a chat breaks the tab metaphor.
- **Miller's Law** — a Project can hold hundreds of conversations, so the rail
  groups and searches durable Threads instead of turning history into tabs.
- **Von Restorff Effect** — activity or failure stands out only when it changes
  what a person can do. Decorative status makes real recovery invisible.

## Open challenges

- **B1 — navigation shell geometry**: determines where the Project chat rail
  sits in relation to the familiar tab strip.
- **B16 — conversation tab identity** (primary): determines how a Thread is
  recognizable without turning the tab strip into provider branding.
- **B5 — route rationale**: a provider continuation must explain an unusual
  route without decorating the common focus/open case.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Render LLM conversations as first-class browser tabs without
> making a normal tab strip feel like a chat application or hiding which
> Project, provider, and recovery state a Thread belongs to.
>
> **Layout.** Use the winning browser shell. Show 14 mixed web and Thread tabs
> in one named space, a Project chat rail containing 40 Threads, and a focused
> Thread alongside an ordinary web page. Include pinning, drag/reorder, a
> narrow width, and a same-space split with a web source beside a Thread.
>
> **Content.** Show one live-capable Thread, one reference-only Thread, one
> unavailable provider Thread, and one Thread already open in another window.
> Use varied realistic titles; status must remain understandable in greyscale.
>
> **Audience.** Someone who treats an ongoing LLM conversation as a place they
> return to throughout a day, not as an isolated destination outside browsing.
>
> **Variations.** Render one full answer for each **B16** option, then test it
> inside the winning **B1** shell. Show the same Thread closed, focused, and
> unavailable so the lifecycle is visible rather than implied.
>
> **Must hold.** A Thread is a durable Resource; a local View contains its tab
> instances. Closing one tab instance never archives or deletes the Thread.
> A Window never mixes spaces in its tab strip or split. Provider identity,
> Project identity, space identity, and Profile identity never collapse into
> one badge, and a provider session is never inspected or assumed.

## Contract links

- [state contract](state-contract.md)
- [02 — Browser chrome anatomy](02-browser-chrome-anatomy.md)
- [07 — Knowledge-aware command box](07-knowledge-aware-command-box.md)
- [19 — Provider Project binding](19-provider-project-binding.md)
- [14 — Working Set restore](14-working-set-restore.md)
- [ADR-0017](../../decisions/ADR-0017-provider-conversation-resources-and-tab-views.md)
