# ADR-0036: Signed-in sites as Connections, sensitive-site guards, and how Skills are made

- **Status:** Accepted, founder 2026-11-04
- **Date:** 2026-11-04

## Context

[ADR-0035](ADR-0035-instructions-are-memory-and-project-parts.md) gave a
Project four parts: Knowledge, Skills, Connections and Runs. Round 5 asked how
to make each part strong. Three reviewers (Opus, Fable, Astra) answered blind.
The records are in `.work/shape-presets/power-*.md` and
`.work/shape-presets/power-synthesis.md`. The founder chose on 2026-11-04.

What the docs already say:

- A Connection is a Profile-local authorization for an account or app,
  held as device-local credential references
  ([GLOSSARY](../GLOSSARY.md#connection)). A Project reaches it only through a
  Binding and a Binding Use Grant ([GLOSSARY](../GLOSSARY.md#binding-use-grant)).
- [Browser agent Runs](../features/browser-agent-runs/README.md) already work
  in the person's logged-in sites. Stage 1 is read and navigate only:
  `browser.read_visible`, `browser.read_background` and `browser.navigate`.
  Cookies and raw credentials never reach the model.
- A Run reaches a person's tab only through a Browser Lease. Only a person
  grants one. It names the space, the Profile and the target, it expires, and
  it never carries over
  ([51](../sitemap/browser/51-browser-lease-grant.md),
  [52](../sitemap/browser/52-lease-audit-and-revocation.md)).
- Full access never lowers the safety floor. A sensitive origin still asks or
  denies ([ADR-0033](ADR-0033-run-permission-modes.md) item 4). The
  sensitive-origin list is signed policy data
  ([runtime policy § 8](../features/runtime-policy-and-consent/architecture.md)).
- A Skill requests authority when it runs; it never grants it. Skills are
  declarative today ([GLOSSARY](../GLOSSARY.md#skill)).
- The **Banking** kit sets up a space in its own Profile
  ([ADR-0034](ADR-0034-browser-shape.md) item 16).

The reviewers named one top risk. The password stays safe, but the page
content (a bank statement) can still reach a model.

## Decision

### Signed-in sites are Connections

1. **A Connection has two kinds.**
   - **Via your sign-in.** No key. The Run reads the site through the browser,
     in the person's own signed-in tab.
   - **Via a key.** An API token or an MCP server. The credential broker holds
     the token. A model never sees it.
2. **A sign-in Connection is read-only.** It allows only the Stage 1 verbs:
   `browser.read_visible`, `browser.read_background` and `browser.navigate`.
   `browser.fill`, `browser.submit`, `browser.download`, `browser.upload` and
   `credential.use` are never part of it.
3. **It works through a time-limited grant for one tab.** That grant is a
   Browser Lease on one tab, granted per Run
   ([51](../sitemap/browser/51-browser-lease-grant.md)). It is conjunctive
   with the Run Grant and the Binding Use Grant. A saved Run does not carry it
   over; each Run asks again.
4. **The person picks the site first.** A sign-in Connection exists only after
   the person picks the site. A Run or a model can never propose a site the
   person did not pick.
5. **The password never reaches a model.** Nor do cookies, Profile storage or
   a DevTools endpoint ([50](../sitemap/browser/50-run-browser-context.md),
   [53](../sitemap/browser/53-brokered-browser-actions.md)).
6. **Account authorizations belong to the Profile.** A Project keeps only the
   Bindings it uses. Removing a Binding from a Project leaves the Profile's
   authorization in place.

### All three guards on sensitive sites

A site is sensitive when it is on the Runtime's sensitive-origin list, or
when it is open in a Banking space or Profile.

7. **Exact-rows preview on this Mac.** Before any model sees page content from
   a sensitive site, Dunton shows the person the exact rows or text it would
   send. The preview is built on this Mac. The person approves or removes rows.
   Nothing reaches a model until they approve.
8. **Banking uses only a model on this Mac.** A Banking space or Profile may
   use only a model that runs on this Mac. Page text from it never goes to a
   cloud model. If no model on this Mac is set up, the Run cannot read the
   page and says so.
9. **Ask page by page, even in Full access.** On a sensitive site, the Run
   asks before reading each page, even when the Run has Full access. This
   makes the [ADR-0033](ADR-0033-run-permission-modes.md) item 4 floor exact
   for page content.
10. **The guards add up.** In Banking, all three apply at once. No guard
    replaces another.

### How Skills are made

11. **Save as a Skill, from a Run's receipt.** The specific values in the Run
    become inputs. "Try on this tab" runs it once before saving.
12. **Teach a Skill.** The person shows the job once, on purpose. Recording
    starts only on that gesture, shows that it is recording, and stops when
    the person stops it.
13. **Ordinary browsing is never recorded** to make a Skill. One exception, founder 2026-11-04: with the Browsing journal on (RFC-0018), the Steward may notice a repeated pattern and propose "Teach a Skill?", citing the journal entries. That proposal is only an offer. No steps are taken from the journal; recording starts only when the person starts teaching, and the result is an untested draft like any other.
14. **A new Skill starts as an untested draft.** This holds for both ways.
15. **An imported `SKILL.md` grants no authority.** It arrives as an untested
    draft. Its file format still needs its own ADR
    ([ADR-0035](ADR-0035-instructions-are-memory-and-project-parts.md)
    Consequences).
16. **A Run pins the Skill version it uses.** A later edit to the Skill never
    changes a Run that already started, or its receipt.
17. **Making a Skill is model work.** Turning a receipt or a demonstration into
    a Skill follows the guards above when a sensitive site is involved.

## Consequences

### Positive

- People can use their signed-in sites without making API keys.
- A key-based Connection and a sign-in Connection both end in one Connection
  record, one Binding and one receipt trail.
- A bank statement reaches a model only after the person saw the exact rows,
  and in Banking only a model on this Mac.
- Skills come from real work. A Skill is never inferred from browsing the
  person did not mean to teach.
- A pinned version makes a Run's receipt repeatable and reviewable.

### Negative

- Previews and page-by-page asks slow down work on sensitive sites. Full
  access no longer means "no prompts" there.
- Banking work depends on a model on this Mac. A small Mac may be too slow, or
  may have no model.
- `browser.navigate` is read-only by verb, not always by effect. Following a
  link can still change something on some sites (a "log out" or "confirm"
  link). Policy data must catch those cases.
- A saved or Scheduled Run that needs a sign-in Connection cannot run with
  nobody present. It moves to `blocked` and raises an attention item, as the
  [scheduled-runs](../features/scheduled-runs/README.md) charter already says
  for an ask with nobody present.
- What turns an untested draft into a tested Skill is not decided yet.
- Docs that need to follow this ADR:
  - [51](../sitemap/browser/51-browser-lease-grant.md) lets a Run request "a
    tab or group" and name the target itself. A sign-in Connection is one tab,
    on a site the person picked.
  - [52](../sitemap/browser/52-lease-audit-and-revocation.md) and
    [53](../sitemap/browser/53-brokered-browser-actions.md) show fill, submit,
    download and upload under a lease. A sign-in Connection never allows them.
    Those verbs still wait for their own ADR
    ([browser agent Runs open question Q1](../features/browser-agent-runs/open-questions.md)).
  - The [Connection](../GLOSSARY.md#connection) glossary entry said every
    Connection is held as credential references. A sign-in Connection holds
    none (updated with this ADR).

## Rejected options

- **Keys only.** Most sites people use have no API, or one most people will
  never set up. Keys only would leave the biggest edge on the table. The
  founder took the edge and the three guards that come with it.
- **Recording ordinary browsing to find Skills.** It would watch everything to
  catch the few jobs worth repeating. People would not know what was kept. A
  Skill is made only from a receipt or a demonstration the person chose.
- **One guard only.** Each reviewer offered one guard, and each guard leaves a
  gap. A preview alone still sends approved rows to a cloud model. A local
  model alone still reads every page with no ask. Asking per page alone still
  sends the whole page once it is allowed. Together they close all three.

## Revisit when

- People approve exact-rows previews without reading them.
- Models on this Mac are too weak for the Banking jobs people try.
- A sign-in Connection changes something on a site through navigation alone.
- People ask for sign-in Connections in Scheduled Runs with nobody present.
- Almost nobody uses one of the two ways to make a Skill.
