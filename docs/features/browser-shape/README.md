---
title: Dunton — Browser Shape
type: charter
app: dunton
feature: browser-shape
delivery_status: proposed
date: 2026-09-11
amended: 2026-11-04
surface: browser + Chrome extension + Runtime
depends_on: [runtime-policy-and-consent]
owns_adr: [ADR-0034]
requires_adr: [ADR-0004, ADR-0012, ADR-0016, ADR-0024, ADR-0030, ADR-0033, ADR-0035]
tags: [charter, browser, shape, kits, space-setup, progressive-disclosure, ai-optional, settings]
---

# Browser Shape

## Outcome

A person chooses what each space has, and whether Dunton uses AI. A space is a
plain browser until it remembers; then it is a Project. "Set up this space…"
on the space label sets one space, usually from a kit. The Profile sets the AI
limit. Every space rests on the same calm frame. Something that is on appears
when the moment needs it. Something that is off leaves no trace on screen, and
an AI feature that is off cannot run a model.

## Delivery boundary

The Runtime enforces the AI switches (Answers and Agent Runs) at the one point where
model calls and provider egress are already checked
([runtime-policy-and-consent](../runtime-policy-and-consent/README.md)).
Space items are presentation: each surface owns how its item hides. Browser
core owns "Set up this space…", kits, the reveal rule, and learned pins
([ADR-0034](../../decisions/ADR-0034-browser-shape.md) amendment items 14–22).
This charter owns the item list, the scope rules, the built-in kits, and the
first-run offer. Each feature's own charter owns its "off" state. A Project's
four parts are owned by
[ADR-0035](../../decisions/ADR-0035-instructions-are-memory-and-project-parts.md).

## What a space has (v1 list)

There is no global Projects switch and no Profile-wide preset. Items live in
one of three homes:

- **Profile Settings** — what is the same in every space of the Profile, and
  the two AI masters.
- **Set up this space…** — what one space has. A kit fills it in one click.
  The items are never called "tools" on screen.
- **Where they are used** — Skills, Connections and Runs. They are not setup
  items.

Answers and Agent Runs each have a master; a feature is on only when its
master and its own switch are both on. Answers and Agent Runs rows say
"Allow …": off forbids it. Space items say what they show: off hides them.

### Profile — set in Settings, the same in every space

These hold Profile-local data, so a space cannot differ.

| Switch | Feature charter | What "off" removes |
| --- | --- | --- |
| Library | [profile-bookmark-library](../profile-bookmark-library/README.md) | Dunton's bookmark library. Native bookmarks stay. |
| Bangs | [dunton-bangs](../dunton-bangs/README.md) | Bang shortcuts in the address bar |
| Attention controls | [attention-controls](../attention-controls/README.md) | Quiet Mode and attention rules. Turning it off never removes a rule the person set; the rules wait. |
| Learned pins | ADR-0034 amendment item 20 | The two learned slots by the address bar. Off deletes the counts. |

### This space — set in "Set up this space…"

The kit columns are the built-in kits, confirmed by the founder on
2026-11-04. A kit sets only what the space keeps and its security. **Banking**
is Browse in its own Profile, because spaces in one Profile share cookies,
passwords and extensions; it also limits the space to its sites, locks when
away, and turns answers off.

| Item | Feature charter | What "off" removes | Browse | Research | Build |
| --- | --- | --- | --- | --- | --- |
| Knowledge | [sitemap 16](../../sitemap/browser/16-project-knowledge.md) | Keep, Knowledge search and review. Turning it on makes the space a Project; turning it off deletes nothing. | off | on | on |
| Workshop | [workshop](../workshop/README.md) | The Workshop. Only in a space that is a Project. | off | on | on |
| Vaults and export | [open-project-vaults](../open-project-vaults/README.md), [portable-interchange](../portable-interchange/README.md) | Vault binding and Project export. Only in a space that is a Project. | off | on | on |
| Personas | [profile-local-personas](../profile-local-personas/README.md) | Persona choice and its menu | off | on | on |
| Code Environments | [code-environments](../code-environments/README.md) | Code Environments and their entry points | off | off | on |
| Development Sessions | [development-sessions](../development-sessions/README.md) | Development Sessions and the loopback dev-origin trigger | off | off | on |
| Shares, Outposts, Team Knowledge | [knowledge-domains](../knowledge-domains/README.md) (Team Knowledge) | Sharing a Project outside the device; team-owned knowledge | off | off | off |

Shares, Outposts and Team Knowledge send data off the device, so no kit turns
them on; they turn on one by one, per Project. A kit may also carry template
content (note headings, starting tasks) and name suggested Skills. It never
carries saved pages or notes, never carries a Connection, and never turns
Agent Runs on. A person's own kit ("Save as a kit…") follows the same rules.

A sub-space can follow its parent ("Same as <parent>"); changing one item stops
only that item following. A new space can copy another space's setup once.

### Helpers — offered on the page, never in a kit

Founder, 2026-11-04. Helpers change how a page opens, not what a space keeps,
so no kit sets them. Each offers itself when it helps, explains itself once,
and switches off where it appears; the site menu (the lock) holds per-site
choices.

| Helper | Feature charter | Where it is set |
| --- | --- | --- |
| Reading view | [site-lens-foundation](../site-lens-foundation/README.md) | Profile default; a space or a site may override; the most specific wins ([ADR-0016](../../decisions/ADR-0016-site-lenses.md) amendment). |
| Glance | [glance](../glance/README.md) | Profile, and per site in the lock menu. Opened by holding a link or force-clicking, or from the right-click menu. |
| Splits | [sitemap 15](../../sitemap/browser/15-splits-and-layout.md) | Always available from a link's menu; nothing to set per space. |

### Master: Answers — a model replies when asked

No kit sets these. The separate **Answers — AI replies when you ask** choice
(first run and Create Profile) turns this master on with all four features.
In a space that is not a Project, Threads run as page Threads
([ADR-0024-note](../../decisions/ADR-0024-note-provisional-page-threads.md)).
Models are chosen here, in Profile Settings › Answers.

| Switch | Feature charter | What "off" removes |
| --- | --- | --- |
| Project Threads | [project-threads](../project-threads/README.md) | Every Thread tier, including Tier 0 local-model answers and page Threads; the Thread side panel and HUD entry |
| Lens AI | [site-lens-foundation](../site-lens-foundation/README.md) | Article questions, generated timelines, summaries. Lens reading stays. |
| Sweep | [sweep-wedge](../sweep-wedge/README.md) | Cited research synthesis Runs |
| Provider conversations | [provider-conversations](../provider-conversations/README.md) | Dunton's binding of AI chat tabs. The sites still open as ordinary pages. |

### Master: Agent Runs — a model starts or continues work on its own

No kit and no card turns this master on. It is a Settings choice only.

| Switch | Feature charter | What "off" removes |
| --- | --- | --- |
| Steward | [runtime-policy-and-consent](../runtime-policy-and-consent/README.md) (owns [ADR-0006](../../decisions/ADR-0006-steward-and-isolated-workers.md)) | The resident per-Project agent. DUNTON.md already says a Project "may have" one; off resolves that to "no". |
| Browser agent Runs | [browser-agent-runs](../browser-agent-runs/README.md) | Agent Runs that drive the browser |
| Scheduled Runs | [scheduled-runs](../scheduled-runs/README.md) | Runs that start on a schedule |
| Outside agents | [agent-control-surface](../agent-control-surface/README.md) | CLI and MCP clients starting Runs |

### Where Skills, Connections and Runs appear

A Project keeps four parts: Knowledge, Skills, Connections and Runs
([ADR-0035](../../decisions/ADR-0035-instructions-are-memory-and-project-parts.md)).
Only Knowledge is a setup item. The other three appear where they are used:
⌘K, the Ask box, "Hand this off…" in page and Thread menus, and the Project
page. Permissions are chosen per Run (Ask or Full access,
[ADR-0033](../../decisions/ADR-0033-run-permission-modes.md)). Schedules are
Scheduled Runs. There is no Agents list: a saved or scheduled Run is what
people mean by an agent.

Rules for new rows: a new item picks one home and adds its row, with each
built-in kit's value, before it ships. A new AI feature arrives off in every
Profile ([ADR-0034](../../decisions/ADR-0034-browser-shape.md) item 10). A
feature that both answers and acts goes under **Agent Runs**. A new row says
where the item appears on need, in a slot that already exists.

## Acceptance criteria

- A feature whose own switch is on but whose master is off behaves as off.
- With the Answers and Agent Runs masters off, a full walk of the browser and
  extension finds no AI button, menu item, hint, placeholder, or prompt, and no
  model process or provider connection starts.
- A model request for a feature whose switch is off is refused by the Runtime
  and leaves a receipt, even when the request comes from a CLI or MCP client.
- If the switches cannot be read, every AI feature behaves as off.
- A Project or space set to "off" stays off in a Profile set to "on". Neither
  can turn on an AI feature its Profile has off. A space may change its own
  items.
- Turning an AI switch off stops that feature's running Runs before their next
  request.
- Only a gesture in Dunton's own settings UI (Settings, the space-label menu,
  ⌘K) turns a switch on.
- At rest, every space shows only tabs, the address bar, the space label, the
  identity and safety indicators, and any learned pins.
- A space with no Project shows no Project title, control, menu, Home section
  or ⌘K row. There is no global Projects switch.
- Something that is on appears only in a slot that already exists, never as a
  new toolbar button, and never takes focus when it appears.
- A learned pin appears only in a newly opened window, shows why it is there,
  and can be unpinned. An open window never changes shape.
- Picking another kit for a space changes no AI switch and deletes nothing.
- No kit, built-in or saved, carries a Connection, saved pages or notes, or
  turns Agent Runs on.
- Changing one item in a sub-space that follows its parent stops only that
  item following.
- No screen calls space items "tools".
- The first-run offer never blocks browsing. Until it is answered, every space
  is plain and every AI switch is off.
- "Set up this space…" is on every space label and in ⌘K.

## Contract links

- [ADR-0034](../../decisions/ADR-0034-browser-shape.md)
- [Sitemap 08 — Browser Shape](../../sitemap/browser/08-browser-shape.md)
- [Sitemap 00 — First run and import](../../sitemap/browser/00-first-run-and-import.md)
- [Sitemap 12 — Create a Profile](../../sitemap/browser/12-create-profile.md)
- [Heft and Reach](../../product/16-heft-and-reach.md)
- [Open questions](open-questions.md)
