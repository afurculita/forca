# Grok Bot: durable agents and visible work surfaces

> Research snapshot: 12 August 2026. Grok Bot is in early beta; revalidate its
> behavior before treating any detail as a product dependency.

## The important distinction

Grok Bot separates three things that are easy to conflate:

```text
Bot       = persistent named teammate: role, conversation, memory, routines
Computer  = one persistent cloud machine assigned to the user account
Screen    = a separate visible work surface for one Bot on that computer
```

Every Bot has its own screen, so several Bots can use browser and desktop tools
in parallel. A Bot can run one computer-use task on its screen at a time.

The screens are **not** separate computers or security boundaries. All of a
user's Bots share the same cloud computer, including its files, browser
cookies/sessions, command-line credentials, app logins, and installed
connectors. A Bot may therefore continue from another Bot's saved work, but a
credential placed there is available to the entire Bot roster.

## Strong ideas

### A Bot is a durable role, not a disposable prompt

Grok gives a Bot a name, job, own conversation, role-specific memory, skills,
and routines. The documentation recommends creating a separate Bot only when
there is a stable difference in ownership, tools, working style, approval
boundary, or recurring schedule.

This is a useful antidote to a flat list of temporary chats. It makes an agent
legible as a teammate with a continuing responsibility.

### Parallel work needs a visible surface

The per-Bot screen makes concurrent browser and application work understandable
and interruptible. A user can open the Agent Computer from the conversation to
watch clicks, typing, navigation, and status, or take over for a sensitive
human-only step such as a passkey, two-factor prompt, CAPTCHA, payment, or
identity check.

### Collaboration needs visible handoffs

Bots can exchange asynchronous messages, participate in group chats, share
files, and pass ownership. The handoff is visible in the conversation rather
than hidden in a planner trace. This supports a practical rule: every stage
should have one clear owner.

### Repeated work can graduate deliberately

Grok can learn a demonstrated workflow and turn it into a routine. The useful
product pattern is not opaque imitation; it is a proposed reusable procedure
that a user can inspect, test, schedule, and revoke.

## Ceiling of the Grok model

The shared-computer design is convenient for handoffs but has important limits:

- Separate Bots must not be mistaken for separate trust domains.
- An account-wide browser session and credential store can create accidental
  authority and context bleed between otherwise unrelated jobs.
- A Bot's durable memory is helpful context, not an authoritative source; xAI
  explicitly recommends reopening current data for consequential decisions.
- The persistent cloud environment, Bot state, and routine representation are
  provider-managed rather than a portable Project record.
- Deleting a Bot removes its profile, conversation, and routines, but can leave
  shared-computer files and sign-ins behind.

## Lesson for Dunton

Dunton should adopt the useful interaction model while retaining its existing
security and portability model.

```text
Dunton Project   = durable, user-owned work boundary
Dunton Steward   = durable Project responsibility and continuity
Dunton Worker    = role-specific executor for a bounded Run
Dunton Run       = objective, selected context, capabilities, outputs, review
Agent Screen     = live, attachable View of a Run's Browser Runner or app surface
```

**Agent Screen is not a new canonical object.** It is a visible Run surface:
a user can open, observe, pause, redirect, or take over a live browser,
terminal, or application context. `View` remains the spatial/device boundary;
`Run` remains the execution boundary.

Dunton should improve on Grok in five ways:

1. **Make sharing explicit.** Profiles own cookies, logins, extensions, and
   organizational policy. Projects select resources and policy. Runs receive
   only the browser contexts, roots, credentials, and connectors explicitly
   granted to them.
2. **Never use a screen as a security claim.** An isolated Worker Run should
   use a restricted browser context and selected capabilities when possible;
   shared Project resources should be deliberate, labelled, and auditable.
3. **Keep handoffs attributable.** A Worker-to-Worker handoff should record
   sender, recipient, Project revision, resources disclosed, permissions
   delegated, requested outcome, and resulting artifacts or proposed changes.
4. **Keep human takeover safe.** Sensitive authentication and consequential
   actions should use Draft -> Preview -> Commit, with an explicit takeover
   surface where direct human interaction is required.
5. **Store reusable work openly.** A demonstrated or successful workflow should
   become a versioned Dunton Skill or automation proposal with inputs,
   capabilities, validation, schedule, and revocation path—not hidden learned
   behavior.

## Product implication

The Dunton Run Room should pair its transcript, permissions, action log, and
reviewable diff with an optional live Agent Screen. The Project's Attention
Inbox and a compact Run dashboard should show which Runs are working, waiting,
blocked, or ready for review without requiring many permanently open screens.

This preserves the calm daily browser interface while making parallel agent
work observable and controllable.

## Primary sources

- xAI, [Grok Bot overview](https://docs.x.ai/grok-bot/overview), updated 11
  August 2026.
- xAI, [Use the computer and apps](https://docs.x.ai/grok-bot/computer-and-apps),
  updated 11 August 2026.
- xAI, [Create and manage Bots](https://docs.x.ai/grok-bot/bots), updated 11
  August 2026.
- xAI, [Message and collaborate](https://docs.x.ai/grok-bot/chat-and-collaboration),
  updated 11 August 2026.
- xAI, [Approvals, security, and privacy](https://docs.x.ai/grok-bot/approvals-security-and-privacy),
  updated 11 August 2026.
- xAI, [Grok Bot FAQ](https://docs.x.ai/grok-bot/faq), updated 11 August 2026.
