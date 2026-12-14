# ADR-0014: Forgehouse Crafts are reusable with direct Project use and conditional Profile grants

- **Status:** Accepted
- **Date:** 2026-08-14

## Context

Dunton should let a person ask agents to create a useful capability without
making that person build or install a browser extension. The initial tracker
slice proves the safe, local Project lifecycle, but it is intentionally
Project-local and is not a reusable extension-like product.

People also need one authored capability to be available in more than one
Project, in the same way a browser extension can be reused in several browser
Profiles. Some Crafts will need a browser identity, connected account, or
Profile-local setting; many local Crafts will not. Reuse must not erase
Dunton's core boundaries: Profiles hold identity and security context; Projects
hold durable work and canonical data; Views are device/window-local; Runs are
bounded execution branches.

Treating a reusable capability as automatically global would be unsafe. It
could silently obtain access to every Project, conflate data across Profiles,
or carry credentials and policy from one Profile to another.

## Timing

This is an accepted **long-horizon** direction, not an implementation
commitment for the early product. Forgehouse and Crafts follow—not lead—the
Project, Run, capability broker, review/audit, portable-format, and
Project-composition foundations.

## Decision

The user-facing capability system is named **Forgehouse**.

- A person writes a **Commission** in Forgehouse.
- Forgehouse produces a versioned, declarative **Craft** rather than generated
  executable plugin code.
- A Craft revision may be directly added to one or more Projects. Every Project
  use is independently configured, scoped, enabled/disabled, and audited.
- A Craft requiring browser identity, a Connection, or a Profile-local setting
  receives a separate **Profile adapter grant** for the chosen Profile and
  Project use. It is not required for a purely Project-local Craft.
- The primary everyday action is **Add to Projects**. The interface asks for a
  Profile only when it materially affects the Craft's behavior or authority.
- Craft definitions contain no cookies, credentials, secrets, or Project
  records. Project records remain canonical Project state.
- Updates are proposed per Project use and affected Profile adapter grant. No
  update, permission expansion, or cross-Project access is silent.
- A capability that intentionally combines several Projects is a distinct,
  future portfolio-level product with its own scope, policy, and review—not a
  side effect of using one Craft in several Projects or Profiles.

The existing `Workshop` names in the Runtime protocol and
`x-dunton.workshop` DPPS extension namespace remain temporary implementation
details of the current first slice. They require a planned migration and must
not be presented as the product vocabulary.

## Consequences

### Positive

- A person can create a useful capability once and use it in the Projects where
  it belongs, without needless Profile setup.
- The experience matches the intuitive browser-extension reuse model without
  trusting arbitrary browser-extension code.
- When a Profile is involved, its privacy, identity, settings, approvals, and
  lifecycle remain isolated.
- Projects retain portable, inspectable data and never depend on a mutable
  global capability instance.

### Trade-offs

- Forgehouse needs a versioned catalog, Project-use records, update/rollback
  flow, and conditional Profile adapter configuration before reusable Crafts
  can ship.
- Product UI must distinguish a reusable Craft from its Project use without
  burdening people with implementation terminology.
- A future normative Project representation for Craft use requires DPPS
  schemas, migrations, importer rules, and validation support.
- Cross-Project aggregate behavior remains deliberately deferred.

## Amendment 2026-11-04: Forgehouse stays off screen

Founder decision. Accepted text above is unchanged.

- Forgehouse is not an on-screen word for now. People see the verb **Make**,
  inside the Project, in a focused making view opened on request. "Make a
  helper" and "Make a tracker" are offered after a useful Run, never on the
  resting screen.
- A Craft holds and shows. Runs do the work. Page data reaches a Craft only
  through a Run, with its Connections and the sensitive-site guards of
  [ADR-0036](ADR-0036-signed-in-site-connections-sensitive-guards-and-skill-making.md).
- The noun **Craft** appears only where a noun is needed (the Library "Made"
  filter, the review card).
- No design canvas in the first version of Make; it may come later. See the
  amendment in
  [ADR-0013](ADR-0013-declarative-project-workshop.md).
- Timing is unchanged: "Add to Projects" and the Profile adapter grant
  remain the long-horizon model. They are late in the roadmap and need no
  Forgehouse screen today.

## Related

- [ADR-0003](ADR-0003-dunton-owns-canonical-project.md)
- [ADR-0004](ADR-0004-profile-project-view-run.md)
- [ADR-0007](ADR-0007-native-runtime-and-capability-broker.md)
- [ADR-0008](ADR-0008-integrate-agent-harnesses.md)
- [ADR-0013](ADR-0013-declarative-project-workshop.md)
- [Forgehouse architecture](../architecture/08-workshop.md)
