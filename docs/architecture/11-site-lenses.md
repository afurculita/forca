---
surface: platform
---

# Site Lenses

## Delivery position

Site Lenses are a later **Phase 3A** presentation track. They begin only after
Sweep validates selected-source, citation, egress, and review behavior. They
do not broaden Phase 1's HUD/capture permissions or displace the Project
continuity loop.

The product promise is deliberately user-invoked:

> When a person invokes Dunton on a supported page, it can offer a beautiful,
> source-anchored way to read, navigate, or study that page.

## Purpose and boundaries

A Lens is not a Project, a Resource type, a named browsing space,
origin-to-space rule, Run, Craft, or source of authority. It is a first-party
presentation adapter for one supported document.

| State | Scope | Rule |
| --- | --- | --- |
| Lens session and `LensPageProjection` | temporary View / document epoch | Untrusted, host-local, discarded on close or navigation. |
| Reader density, theme, and default-use settings | Host-local preference per Profile, space or site; most specific wins | Inspectable and resettable; never portable Project state. ADR-0016 amendment 2026-11-04. |
| Kept page arrangement (a model's map of a site's page parts) | Host-local, per site, only by explicit choice | Non-executable data; later visits send nothing to a model. |
| Captured page, note, clip, or bookmark | Project Resource / Artifact | Created only by an explicit user action with provenance. |
| AI answer, summary, timeline, or verification | Run output | Uses selected captured Resources, a Run Grant, citations, and review. |

The existing Project, Profile, View, and Run boundaries remain unchanged.

## Authority path

```text
User invokes “Read with Dunton” on this active tab
        ↓
Runtime authorizes browser.read_visible for one document
        ↓
First-party host extractor produces an untrusted LensPageProjection
        ↓
Approved native Reader / Thread / Transcript renderer
        ↓
Return to original | resolve source anchor | explicitly capture | later start a Run
```

The host acquires the browser capability only after explicit invocation. The
Runtime records the exact target, origin, route sensitivity, duration, actor,
and result. The projection is neither durable Project context nor model input
by default.

## Lens contract

### Descriptor

A first-party descriptor is versioned host code and static metadata. It is not
a downloaded executable plugin.

```ts
type LensDescriptor = {
  id: string;
  version: string;
  routePolicy: {
    allowedOrigins: string[];
    allowedKinds: string[];
    deniedRoutePatterns: string[];
  };
  extractorVersion: string;
  supportedModules: string[];
  requestedOperations: Array<"browser.read_visible" | "resource.capture">;
  fixtures: string[];
};
```

`requestedOperations` is an explanation of what a Lens may ask for. It does
not confer permission. The Runtime/broker independently decides every request.

### Projection and anchors

```ts
type LensPageProjection = {
  session: {
    id: string;
    lensId: string;
    lensVersion: string;
    extractorVersion: string;
    documentEpoch: string;
  };
  source: {
    exactUrl: string;
    canonicalUrl?: string;
    origin: string;
    title?: string;
    language?: string;
    classification: "public" | "sensitive" | "blocked";
  };
  blocks: LensBlock[];
  anchors: SourceAnchor[];
  supportedModules: string[];
  trust: "untrusted_web_content";
};

type SourceAnchor = {
  id: string;
  nativeTarget: string;
  quote?: string;
  timestamp?: number;
  extractorVersion: string;
};
```

Every generated visual item that summarizes or rearranges source material must
retain an anchor. An anchor resolves locally back to the original section,
comment, post, citation, or video timestamp where the host supports it.

## Host behavior

### Dunton for Chrome

- Entry is a toolbar/hotkey-invoked HUD action on the active tab.
- The Lens is temporary and reverses on close, Escape, navigation, or explicit
  **Return to original**.
- It has no static `<all_urls>` permission, background content script, browser
  history/cookie/form-value access, or persistent page access.
- The side panel remains the durable Project review and recovery surface; it
  does not become a hidden live-page reader.

### Dunton Browser

The Browser may render a richer reader, split, transcript workspace, or
conversation view through the same Lens contract. Browser core still owns
navigation, Profile selection, downloads, permission prompts, and any browser
lease. A Lens cannot use visual adaptation to bypass those decisions.

## Rendering, extraction, and safety

- Renderer modules are Dunton-owned and explicitly allow-listed. Examples:
  `reader`, `outline`, `citationNavigator`, `threadMap`, and `transcript`.
- An extractor reads only the policy-authorized visible document. It excludes
  sensitive routes, credential-bearing URLs, sign-in/payment/admin flows,
  form-heavy surfaces, DMs, drafts, composer surfaces, and hidden browser
  storage.
- Lenses have no arbitrary network access. A public-site API requires a
  separately designed, rate-limited first-party path; a provider/model request
  uses `network.send` under a Run Grant.
- First-party descriptors and renderers ship with the host. Any future
  compatibility disable information is signed, non-executable, disclosed, and
  sent without page data.
- Capture is independent: a user may read without saving, and may save a
  bounded Resource without opening a Lens.

## First-party delivery sequence

1. **Site Lens foundation** — `browser.read_visible` receipt, route classifier,
   ephemeral projection/anchor contract, first-party descriptor registry,
   native renderer allow-list, fixtures, and visual regression coverage.
2. **Wikipedia Reader** — public mainspace articles; better typography and
   hierarchy, table of contents, infobox/citation navigation, source anchors,
   and local return to the original article. No AI is required.
3. **Hacker News Discussion Reader** — public stories/comments; readable
   hierarchy, branch controls, orientation, permalinks, and source/article
   context before argument summaries.
4. **YouTube Study Lens** — later, after BrowserHost layout and caption/media
   policy proof; transcript/timestamp primitives remain source-linked.
5. **X Conversation Lens** — later, public read-only routes first and only
   after sensitive-surface, reliability, and legal/product review. DMs,
   composer, drafts, account/admin, and settings routes remain excluded.

Amended 2026-11-04 ([ADR-0016](../decisions/ADR-0016-site-lenses.md)): the
first release pairs the foundation and the article layout with "Arrange this
page", a model-made map of any other page. The named site layouts above follow
where those maps are weak or a site is visited often.

## Relationship to Runs and Forgehouse

An AI Lens feature is a presentation of a normal selected-source Run, not a
new adapter privilege. The user first selects/captures the required Resource,
reviews the provider/model/egress scope, and receives a cited, reviewable
output through the existing Run lifecycle.

Community Lens authoring is not a Phase 3A goal. It resembles a future
Forgehouse capability and must wait for mature catalog, revision, rollback,
capability, and Profile-adapter-grant safeguards. First-party Lenses establish
which descriptor fields and renderer modules are actually stable.

## Related

- [System overview](00-system-overview.md)
- [Permissions, security, and egress](05-permissions-security-and-egress.md)
- [Browser-first platform](07-browser-first-platform.md)
- [Context and capability layers](10-context-and-capability-layers.md)
- [ADR-0016](../decisions/ADR-0016-site-lenses.md)
- [Site Lens foundation charter](../features/site-lens-foundation/README.md)
