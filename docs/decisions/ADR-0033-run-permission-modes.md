# ADR-0033: Run permission modes — Ask and Full access

- **Status:** Accepted
- **Date:** 2026-09-11
- **Amended:** 2026-09-11 (item 5: paired CLI and MCP clients)

## Context

Founder direction (2026-09-11): Dunton must cover everything Aside already
does ([Aside analysis](../research/2026-09-11-aside-analysis-and-dunton-implications.md)).
Aside runs each agent session in one of two modes. `ask` (also named `guard`)
is the default and asks before touching folders outside scope. `full-access`
removes that gate. The user picks the mode per session and can change it
mid-session.

Two existing rules stood in the way:

1. The [runtime-policy-and-consent](../features/runtime-policy-and-consent/README.md)
   charter required a **fresh**, explicit, reviewable grant before every
   egress, and a separate fresh grant before a readable local file becomes
   model context.
2. The [permissions contract](../architecture/05-permissions-security-and-egress.md)
   says "do not collapse authority into one 'agent access' switch".

The contract itself already allows egress decisions to be "one-time or
persistent", so rule 1 is a charter choice, not a contract limit.

## Decision

1. **Two modes per Run: Ask (default) and Full access.** No alias such as
   `guard` is added. A Run starts in Ask unless the user chooses otherwise.
2. **A mode is a preset, not a switch.** Choosing Full access issues an
   ordinary Run Grant whose dimensions are filled in explicitly. The Runtime
   still decides each request per verb against that Grant. Nothing in the
   Runtime reads a single "agent access" flag.
3. **What Full access pre-authorizes, for the life of the Run:**
   - `resource.read` and `file.read` on any local path the Runtime can read,
     not only the Project's roots;
   - `network.send` to the provider and model named in the Run Grant, within
     its budget, without a per-send preview. The provider, model, and budget
     are fixed when the Grant is issued.
4. **The floor Full access never lowers:**
   - Safety policy data still applies. A sensitive origin, a payment amount,
     a credential field, or a captcha still asks or denies
     ([charter architecture § 8](../features/runtime-policy-and-consent/architecture.md)).
   - Secrets keep their contract: raw credential values never reach a model,
     and the Runtime's own state, the keychain, and browser credential and
     cookie stores are never readable as files.
   - Verbs outside item 3 keep their own defaults. `resource.capture` stays
     a user gesture. `memory.propose` stays Draft → Preview → Commit. Later
     verbs such as `browser.fill`, `browser.submit`, `credential.use`, and
     `external.publish` are not covered unless their own charter decides so
     by a later ADR.
   - Every request still produces a receipt. Denials included.
5. **Superseded by the 2026-09-11 amendment.** Only the local user can choose Full access. A direct gesture in
   Dunton's UI or a flag on a locally run CLI command. Web text, Thread
   content, skills, Crafts, channel messages, and agents can never select or
   request it. This extends the charter rule that web text is data.
6. **Switching mode mid-Run is explicit.** The user switches, the Runtime
   issues a new Grant revision, and a receipt records the switch. This is not
   the "silent broadening" the contract forbids. Switching back to Ask takes
   effect before the next request.
7. **Full access is always visible.** Every surface that shows the Run shows
   its mode for the Run's whole life.

## Consequences

### Positive

- Parity with Aside for long agent Runs and CLI/MCP delegation, where
  per-step prompts make the agent unusable.
- The Runtime keeps one enforcement path. Modes only change what the Grant
  contains.
- Receipts make a Full access Run fully auditable after the fact.

### Negative

- A Run hijacked by prompt injection in Full access can read any readable
  local file and send it to the named provider, up to the budget, with no
  prompt. The floor, the pinned provider, and the budget limit the damage.
  They do not prevent it.
- Review moves from before the action to after it. W-07 (the human's job
  becomes review) now depends on receipts being readable, not just stored.
- The charter's "fresh grant per egress" guarantee now holds in Ask mode
  only.

## Revisit when

- An incident or audit shows data leaving through a Full access Run.
- Usage shows most Runs choose Full access, which would make Ask mode theatre
  rather than a real default.
- A Project-level or Profile-level default mode is requested. This ADR
  allows only a per-Run choice.

### Amendment (2026-09-11): Paired CLI and MCP clients

Item 5 allowed Full access through "a flag on a locally run CLI command" and
also said agents can never request it. A coding agent that runs the CLI is
both, and the Runtime cannot tell whether a person or an agent typed a
command. The [agent control surface](../features/agent-control-surface/README.md)
charter exposed the gap.

Item 5 now reads:

> **Item 5 — Only the person makes Full access effective.**
>
> - In Dunton's UI, the person chooses it directly for a Run.
> - Every CLI or MCP caller is a paired client and is treated as an agent,
>   including the person's own terminal. A client may *request* Full access
>   with a flag. The request takes effect only if one of these holds:
>   - the person confirms it in Dunton's UI for that Run; or
>   - the person granted that client a **Full access allowance** at pairing
>     or later in Dunton's UI. The allowance is off by default, names the
>     client, can be revoked at any time, and has a receipt when granted and
>     when revoked.
> - Otherwise the Run starts in Ask mode, and the denied request has a
>   receipt.
> - Web text, Thread content, skills, Crafts, and channel messages are not
>   paired clients. They can never select or request Full access.

The floor (item 4), receipts, mid-Run switching (item 6), and visibility
(item 7) are unchanged. A Run started under an allowance names the client
and the allowance on its receipts.

Add to "Revisit when": an allowance is found granted without the person
understanding it, for example accepted by default during pairing.
