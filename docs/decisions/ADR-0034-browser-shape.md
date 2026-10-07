# ADR-0034: Browser Shape — Interface level and AI Feature Switches

- **Status:** Proposed
- **Date:** 2026-09-11

## Context

Founder direction (2026-09-11): many people dislike bloated browsers and
browsers with AI built in. Dunton must let each person decide how the browser
looks and whether it uses AI, per Profile or per Project.

Nothing today allows this:

- No feature has an off switch. The only way to avoid an AI feature is to not
  invoke it, while its buttons stay on screen.
- Project Threads Tier 0 runs a local model with no prompt at all
  ([ADR-0024](ADR-0024-central-project-threads.md)). "Nothing leaves the
  device" is not the same as "no AI".
- [ADR-0033](ADR-0033-run-permission-modes.md) lists "a Project-level or
  Profile-level default" as a revisit trigger, but only for Run permission
  modes.
- Visual preferences such as density are already Profile-local
  ([ADR-0016](ADR-0016-site-lenses.md)).

Two facts shape the answer. First, every model use in Dunton already passes
through the Runtime as a Run or a Thread tier, so the Runtime is one place
where AI can be refused. Second, Profile and Project mean different things
([ADR-0004](ADR-0004-profile-project-view-run.md)): a Profile is identity and
security, a Project is the work. "May this use AI?" is a security question.
"How busy should the screen be?" is a work question.

## Decision

1. **Browser Shape has two independent parts.** The **Interface level**
   (Minimal or Standard) sets how much Dunton UI is on screen. The **AI
   Feature Switches** set which AI features may exist at all. Minimal with AI
   and Standard without AI are both valid.
2. **Two master switches, with one switch per AI feature under each.** AI
   features fall into two groups: **Answers** (a model replies when the
   person asks) and **Acts** (a model starts or continues work on its own).
   Each group has a master switch. Every Dunton feature that runs a model,
   local or cloud, or integrates an AI provider has exactly one AI Feature
   Switch inside one group. A feature without a switch may not run a model.
   A feature is on only when its group master and its own switch are both
   on. Settings show the two masters; the per-feature detail sits collapsed
   under each. The [Browser Shape charter](../features/browser-shape/README.md)
   keeps the list. Turning both masters off is "all AI off".
3. **AI scope: the Profile sets the limit, a Project can only be stricter.**
   Each switch has a Profile value (on or off) and a Project value (inherit or
   off). The feature is on only when both allow it. A Project can never turn
   on a feature its Profile has off. This lets a sensitive Project be AI-free
   inside an AI-enabled Profile.
4. **Interface scope: the Profile sets the default, a Project may change it.**
   The Interface level has no security meaning, so a Project may pick either
   level.
5. **Shape is resolved per browsing space.** A window is bound to one
   browsing space, which has one Profile and one Project, so every window has
   exactly one effective Shape. The General space uses the Profile values.
6. **Off means gone.** An AI feature that is off shows no button, menu item,
   shortcut hint, placeholder, badge, or "try AI" prompt. No model is
   downloaded or started for it, and no provider connection is opened for it.
   The only place it appears is the Shape settings list.
7. **The Runtime enforces switches and fails closed.** Every model call and
   provider egress names the feature that asks for it. The Runtime refuses the
   request when that feature's switch is off, and writes a receipt. If the
   Runtime cannot read the switches, it treats every AI feature as off. This
   is the opposite of Attention Controls, which fail open
   ([ADR-0030](ADR-0030-attention-controls-and-quiet-browsing.md)), because a
   switch is a promise to the person, not a focus aid.
8. **Turning a switch on needs Dunton's own settings UI.** Only a direct
   gesture there turns a switch on. Web text, Thread content, skills, agents,
   and CLI or MCP clients can never turn one on. Any local actor may turn a
   switch off.
9. **Off takes effect before the next request.** Runs of that feature stop,
   and nothing new starts. Turning a switch on grants nothing by itself: Tier 1
   confirmation, Run Grants, and Ask / Full access still apply.
10. **An update never turns AI on.** An AI feature added by an update arrives
    off in every Profile.
11. **Minimal never hides identity or safety.** Minimal keeps the space label
    (Profile and Project), the Full access indicator
    ([ADR-0033](ADR-0033-run-permission-modes.md) item 7), the remembered Tier 1
    consent indicator ([ADR-0024](ADR-0024-central-project-threads.md)), and
    the browser's own security indicators. It hides the Project UI behind one
    button. Projects keep working: capture, Working Sets, and restore.
12. **First run offers three starting shapes beside a working browser.**
    The offer never blocks browsing
    ([sitemap 00](../sitemap/browser/00-first-run-and-import.md)). Until the
    person answers, the shape is Minimal with every AI switch off. The choices
    set the default Profile's values:
    - **Just a browser** — Minimal, every AI switch off.
    - **Browser and Projects** — Standard, every AI switch off.
    - **Projects and AI** — Standard. The **Answers** master turns on with
      all its features (Threads, Lens AI, Sweep, provider conversations). The
      **Acts** master stays off (Steward, browser agent Runs, Scheduled Runs,
      outside agents) until chosen in Settings.
    Ignoring the offer is a final answer. It does not come back, and Settings
    changes the shape later.
13. **Run permission modes do not change.** Ask and Full access stay a per-Run
    choice. This ADR adds no Profile or Project default mode.

## Consequences

### Positive

- People who do not want AI can use Dunton without seeing or running any. The
  Runtime receipts let them check that promise.
- The daily interface can be as quiet as an ordinary browser, which serves
  priority 8 of [AGENTS.md](../AGENTS.md).
- One enforcement point. Features only have to name themselves; the Runtime
  decides.
- A Project can hold material that must never reach a model, whatever the
  Profile allows.

### Negative

- Every AI charter now owes a switch, a feature name on every model request,
  and a clean "off" state with no leftover UI.
- Test cost grows: each surface in two Interface levels, each AI feature on
  and off.
- "Just a browser" people meet little of what makes Dunton different. Dunton
  without AI has to be worth using on its own: spaces and routing, Projects,
  the continuity loop, and Lens reading. W-07 (the human's job becomes review)
  is a bet only for people who turn AI on.
- The [v1 launch bundle](../features/README.md#v1-launch-bundle) is mostly AI
  features. A person who picks "Just a browser" sees only part of it.

## Revisit when

- Most people pick one starting shape, or never change it. That would make
  the other choices dead weight.
- People ask for a "local models only" option across all features. The
  founder chose per-feature switches over Off / Local / Cloud levels on
  2026-09-11.
- An organization needs to lock a Profile's switches.
