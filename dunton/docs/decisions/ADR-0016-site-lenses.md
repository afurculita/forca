# ADR-0016: Make Site Lenses explicit, source-anchored, host-local presentation adapters

- **Status:** Accepted, later-stage
- **Date:** 2026-08-15

## Context

Dunton should eventually make supported sites meaningfully more beautiful and
easier to navigate. Wikiwand demonstrates the opportunity for Wikipedia; the
many Hacker News readers demonstrate that information hierarchy, typography,
and navigation can be as valuable as added intelligence.

That ambition must not weaken Dunton's existing architecture. A Project is the
canonical durable work boundary; a View is temporary spatial state; a Run is
the bounded path for model use and consequential work. The Chrome MVP has no
ambient page access, persistent content scripts, page-body access in the HUD,
or automatic Project writes. Forgehouse/Crafts are also deliberately not a
general plugin or arbitrary-code system.

## Decision

Dunton will treat a **Site Lens** as a constrained, first-party, host-local
presentation adapter.

- A Lens begins only when a person explicitly invokes it on a supported exact
  page. It is never a background scanner, redirect-first destination, or
  ambient browser assistant.
- A Lens session is a temporary **View**. Its extractor creates an untrusted,
  source-anchored `LensPageProjection` for one document epoch. It is discarded
  on navigation or close unless a person separately saves material.
- A Lens does not create a Project, change a Project, or gain a named-space
  binding, Connection, Run Grant, or browser capability. The Runtime/broker
  alone authorizes `browser.read_visible`, `resource.capture`, `network.send`,
  and durable writes with exact target, scope, duration, and audit receipts.
- Lens descriptors may declare supported native renderer modules and requested
  operations. They cannot grant themselves capabilities, execute remote code,
  load arbitrary CSS/JavaScript, or make arbitrary network requests.
- A captured Resource, note, clip, or saved output enters a Project only by an
  explicit action. Visual preferences such as default density or a preferred
  Wikipedia reader are Profile-local, inspectable, and resettable.
- AI features such as article questions, generated timelines, argument
  summaries, or claim context are bounded, cited Runs over selected captured
  Resources. A Lens never transfers a live page to a model by itself.
- A Lens inherits the source View's exact Browser Context. In Dunton Browser it
  cannot move a live View, split, or rendered Lens session into another named
  browsing space: a Browser Window has one immutable Context. A person who
  explicitly chooses another space opens a fresh destination Window through the
  normal RoutePlan rather than reparenting the Lens.
- Dunton for Chrome provides an active-tab, user-invoked, temporary and
  reversible enhancement or reader view. Dunton Browser may offer richer
  reader/split Views through the same contract, while browser core retains
  navigation, space/Window containment, Profile, and permission authority.

The backing Profile remains the isolation boundary. A browsing space only
organizes Windows and inherits its Profile's session, history, extension, and
permission state; Lens UI must not suggest otherwise. Browser chrome may render
a backing-Profile label to the person, while Lens/Project/Runtime data receives
no raw Profile identifier, storage, or extension inventory. Invoking a Lens
does not grant a Steward or Worker access to its page or to other spaces.

The first product track is first-party only: Site Lens foundation, Wikipedia
Reader, then Hacker News Discussion Reader. YouTube and X follow only after
their respective temporal/media and sensitive-surface prerequisites. A
community Lens SDK or marketplace is deferred until Forgehouse has mature
catalog, revision, rollback, capability, and Profile-adapter controls.

## Consequences

### Positive

- Dunton can deliver a visually ambitious web experience without making browser
  data ambient Project or model context.
- The same source-anchor and renderer contract can serve Wikipedia articles,
  Hacker News threads, YouTube timestamps, and future browser-native layouts.
- A person can always return to the original page and can understand which
  material was only viewed versus explicitly saved.
- First-party renderers can be deeply site-specific without becoming an
  arbitrary extension ecosystem.

### Trade-offs

- Lens activation is less seamless than a persistent redirect or all-sites
  extension, especially in Chrome.
- The first Lens needs a new audited `browser.read_visible` policy path and
  robust route sensitivity/fixture coverage before extraction can ship.
- Site changes can break visual treatment or anchor resolution, so each
  first-party Lens needs versioned fixtures, regression coverage, and a safe
  local disable path.
- Community-created adapters remain deferred even if there is early demand.

## Amendment 2026-11-04: Reading view for any page, set at three levels

Founder decision. Accepted text above is unchanged except where this says so.

- On screen the feature is **Reading view**. "Site Lens" stays the internal
  term.
- **Settings at three levels.** The Profile sets the default; a space may
  override it; a site may override both. The most specific setting wins, and
  the settings panel always says which level is in force. Choices: offer it,
  always, never (plus "follow" at the site and space levels). Look settings
  (text size, theme, width) follow the same three levels. All of them stay
  host-local, never portable Project state.
- **Universal.** A first-party layout for each kind of page: article,
  discussion (the post and the article it links to on top, then the threads),
  product (price, key facts, what buyers say; sponsored rows hidden and
  listed), and more as they are proven. The person can switch layout from the
  Reading view bar.
- **When no layout fits, a model arranges the page.** Only on request ("Arrange
  this page"). The model returns a map of the page's parts, not new prose:
  Dunton shows the page's own words in a first-party layout, every item keeps
  a source anchor, and anything left out is listed. It runs as a normal Run
  under a Run Grant: the model on this Mac by default, only that model in
  Banking, never on sensitive routes. The offer states who does it, what it
  reads, and what is kept.
- **An arrangement may be kept for a site** by an explicit choice ("Use it next
  time"). It is saved on this Mac as data (a non-executable map), so later
  visits send nothing to a model. This narrows the earlier boundary "no
  persistent site adaptation": persistence now needs that explicit choice.
- **"Arrange this page" ships in the first Reading view release** (founder,
  2026-11-04), with the plain article layout. A built-in layout and a model
  arrangement are the same thing underneath: a map of the page's parts. Hand-
  built layouts follow where the model's maps are weak or a site is visited
  often. This needs the model on this Mac and Run Grants first.
- Canvas rows 14–15; [LOG](LOG.md).

## Related

- [ADR-0004](ADR-0004-profile-project-view-run.md)
- [ADR-0007](ADR-0007-native-runtime-and-capability-broker.md)
- [ADR-0010](ADR-0010-browser-core-and-shared-ui.md)
- [ADR-0013](ADR-0013-declarative-project-workshop.md)
- [Permissions and egress](../architecture/05-permissions-security-and-egress.md)
- [Browser-first platform](../architecture/07-browser-first-platform.md)
- [Site Lenses architecture](../architecture/11-site-lenses.md)
- [Site Lenses research](../research/02-site-lenses/findings.md)
