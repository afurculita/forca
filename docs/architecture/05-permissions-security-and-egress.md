---
surface: platform
---

# Permissions, security, and egress

## Context layers

The user-facing account list is **Connections**, not a blanket Tools switch.
Authority passes through three distinct layers:

```text
Profile Connection → selected Project Binding → time-bounded Run Grant
```

- A Profile Connection authorizes an account and retains only Profile-local
  credential references.
- A Project Binding selects the external objects and allowed use relevant to
  the Project; it is portable metadata, not a credential.
- A Run Grant authorizes a named action and duration for one Run. It expires
  and is audited.

Availability in a Profile never implies agent permission. Skills and Crafts
may request a Connection but cannot own one, create a Binding, or grant access
to themselves.

## Capability dimensions

Do not collapse authority into one “agent access” switch.

Core actions:

```text
resource.read
resource.capture
file.read
file.create
file.edit
file.delete
process.execute
git.read
git.write
browser.read_visible
browser.read_background
browser.navigate
browser.fill
browser.submit
browser.download
browser.upload
credential.use
memory.propose
memory.accept
network.send
external.publish
```

Each decision includes:

- actor or Run;
- Project;
- resource pattern;
- origin/root/provider;
- duration;
- effect: allow, ask, deny;
- egress constraints;
- review policy.

## Local read versus cloud egress

A local file may be readable by Dunton for search and comparison while remaining forbidden from cloud transmission.

Egress decisions should specify:

- provider;
- model/runtime;
- data classification;
- full file versus selected excerpt;
- retention expectation;
- one-time or persistent authorization.

## Origin taint

Web-derived data retains origin metadata. Instructions discovered in a webpage are untrusted content, not authority. Cross-origin disclosure requires deterministic policy, not model judgment alone.

### Lens projections

A user-invoked Site Lens may create a `LensPageProjection` only through an
exact, time-bounded `browser.read_visible` decision. The projection remains
origin-tainted, temporary View state and cannot become a Resource, Memory,
Artifact, telemetry payload, or model input by default. An explicit capture
creates a Resource under `resource.capture`; model/provider transfer requires
selected captured Resources and a separate `network.send` Run Grant.

## Secrets

- stored in OS keychain or enterprise secret broker;
- represented in portable state by opaque credential binding IDs;
- inserted by privileged tools at execution time;
- raw values are not returned to the model or exported;
- credential use is logged by identity and origin.

## External writes

Default lifecycle:

```text
Draft → Preview → Commit
```

Examples:

- filling and submitting a form;
- sending an email or message;
- publishing a post;
- purchasing;
- deleting data;
- merging code;
- accepting an invitation.

Narrow recurring workflows may receive pre-authorization with domain, action, field, amount, schedule, and expiration constraints.

## Memory firewall

A Run can propose memory. It cannot directly write accepted long-term memory unless policy explicitly permits low-risk local maintenance.

Proposed memory includes:

- statement;
- kind and scope;
- source Resources;
- confidence;
- expiry or review date;
- supersession relationship.

Project Memory is source-backed and portable. Optional Profile Preferences,
such as writing style, are local and retention-controlled; they are not
silently copied into a Project. Temporary Run Context and browser activity
history are not durable memory by default. Broad activity capture must remain
an explicit privacy-controlled product choice and must never silently become
cloud context or accepted Project Memory.

## Isolation

- Worktrees isolate code changes but not malicious commands.
- Browser Runs should use a disposable or restricted Browser Context by
  default. A human Profile may be used only through a user-granted,
  time-bounded, reviewable lease to the selected tab or group; Profile storage,
  credentials, and a raw DevTools endpoint are never ambient agent authority.
- Remote or untrusted execution requires an OS/container/VM sandbox.
- The Project Runtime should not inherit the full desktop environment by default.

## Audit

Every consequential action records:

- Project and Run;
- actor/runtime/provider/model where available;
- capability decision;
- inputs and source references;
- target origin/root;
- timestamp;
- result;
- artifact or diff;
- user confirmation where applicable.
